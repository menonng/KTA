// The wood on the floor of a wide valley (여의도 샛강, render/streams.ts): willows with hanging
// curtains of twigs and rows of tall poplars, where the core has put them (channel.rs `wood`).
// Near: a trunk with limbs and curtains of its own geometry, instanced. Far: the whole tree on
// crossed cards out of one atlas, a mesh a piece. Shapes follow photographs of the park (looked at
// only, docs/licenses.md); every texture is painted here.
import * as THREE from 'three';
import { vegTint, willowTint } from './seasonveg';

export interface WoodTree { x: number; y: number; z: number; h: number; kind: number; r: number }

/** A card texture painted a batch of strokes and read back a band of rows a step (colour `bg` under
 *  the clear parts, else the mips grow dark rims). */
function* card(w: number, h: number, bg: [number, number, number], draw: (g: CanvasRenderingContext2D) => Generator<void>): Generator<void, THREE.DataTexture> {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  yield* draw(g);
  const d = new Uint8Array(w * h * 4), B = 16;
  for (let y0 = 0; y0 < h; y0 += B) {
    const s = g.getImageData(0, y0, w, B).data;
    for (let y = 0; y < B; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, j = ((h - 1 - y0 - y) * w + x) * 4, a = s[i + 3] / 255; // (bottom row first)
        for (let k = 0; k < 3; k++) d[j + k] = s[i + k] * a + bg[k] * (1 - a);
        d[j + 3] = s[i + 3];
      }
    yield;
  }
  c.width = c.height = 0;
  const t = new THREE.DataTexture(d, w, h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** One hanging twig with its narrow leaves. */
function strand(g: CanvasRenderingContext2D, r: () => number, x: number, y: number, len: number, sway: number, leaf: number) {
  const l = 0.66 + r() * 0.5, end = x + sway;
  g.strokeStyle = `rgb(${128 * l | 0},${116 * l | 0},${78 * l | 0})`;
  g.lineWidth = Math.max(0.8, leaf * 0.12);
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + sway * 0.2, y + len * 0.5, end, y + len);
  g.stroke();
  const n = Math.max(3, Math.floor(len / (leaf * 0.9)));
  for (let i = 0; i < n; i++) {
    const t = (i + r()) / n, px = x + sway * t * (0.4 + 0.6 * t), py = y + len * t, a = Math.PI / 2 + (r() - 0.5) * 1.3, q = leaf * (0.75 + r() * 0.6), k = l * (0.8 + r() * 0.4);
    g.fillStyle = `rgb(${Math.min(255, 172 * k) | 0},${Math.min(255, 163 * k) | 0},${Math.min(255, 116 * k) | 0})`;
    // (a narrow blade)
    g.beginPath();
    g.ellipse(px + Math.cos(a) * q * 0.5, py + Math.sin(a) * q * 0.5, q * 0.62, Math.max(0.6, leaf * 0.13), a, 0, 6.3);
    g.fill();
  }
}

/** Two curtains side by side, 2.6 m wide and 5 m long each. */
function curtainTexture() {
  const W = 1024, H = 1024;
  return card(W, H, [142, 138, 84], function* (g) {
    const r = rng(77);
    for (let c = 0; c < 2; c++)
      for (let i = 0; i < 92; i++) {
        const u = r(), x = c * 512 + 26 + u * 460, top = r() * r() * 420;
        strand(g, r, x, top, (H - top - 6) * (0.42 + 0.58 * r()) * (0.72 + 0.28 * Math.sin(u * Math.PI)), (r() - 0.5) * 36, 13);
        if (i % 3 === 2) yield;
      }
  });
}

/** Whole trees: a willow (left), a poplar (right). */
function farTexture() {
  const C = 512;
  return card(C * 2, C, [126, 122, 78], function* (g) {
    const r = rng(191);
    const limb = (x0: number, y0: number, x1: number, y1: number, w: number) => {
      g.strokeStyle = `rgb(${88 + r() * 20 | 0},${76 + r() * 16 | 0},${62 + r() * 12 | 0})`;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.65, x1, y1);
      g.stroke();
    };
    limb(256, C, 250, C * 0.55, 19);
    for (let i = 0; i < 9; i++) limb(253, C * (0.72 - r() * 0.12), 256 + (i - 4) * 42 + (r() - 0.5) * 20, C * (0.16 + Math.abs(i - 4) * 0.055 + r() * 0.06), 9 - Math.abs(i - 4));
    for (let i = 0; i < 620; i++) {
      // tufts over a dome, each hanging
      const a = (r() - 0.5) * 2, dome = Math.sqrt(1 - a * a * 0.96), x = 256 + a * 226, y = C * (0.44 - 0.4 * dome) + r() * r() * C * 0.42;
      const len = C * (0.12 + r() * 0.3) * (0.7 + 0.3 * Math.abs(a));
      strand(g, r, x, y, Math.min(len, C * 0.93 - y), (r() - 0.5) * 14 + a * 6, 5);
      if (i % 12 === 11) yield;
    }
    // poplar: twigs all pointing up along a slim stem
    limb(C + 256, C, C + 256, 14, 13);
    for (let i = 0; i < 1500; i++) {
      const t = Math.sqrt(r()), y = C * (0.03 + 0.84 * t), wide = 78 * Math.sin(Math.min(1, t * 1.35 + 0.08) * 2.6) + 8;
      const x = C + 256 + (r() + r() - 1) * wide, l = 0.6 + r() * 0.55, q = 7 + r() * 8;
      g.strokeStyle = r() < 0.3 ? `rgb(${104 * l | 0},${88 * l | 0},${68 * l | 0})` : `rgb(${182 * l | 0},${170 * l | 0},${96 * l | 0})`;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y + q);
      g.lineTo(x + (r() - 0.5) * 6 + (x > C + 256 ? 2 : -2), y);
      g.stroke();
      if (i % 100 === 99) yield;
    }
  });
}

function* barkTexture(): Generator<void, THREE.DataTexture> {
  const t = yield* card(128, 256, [96, 86, 74], function* (g) {
    const r = rng(23);
    g.fillStyle = 'rgb(98,88,76)';
    g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 420; i++) {
      const x = r() * 128, y = r() * 256, l = 0.5 + r() * 0.85, len = 18 + r() * 50;
      g.strokeStyle = `rgb(${104 * l | 0},${93 * l | 0},${80 * l | 0})`;
      g.lineWidth = 1 + r() * 2.5;
      for (const [dx, dy] of [[0, 0], [128, 0], [-128, 0], [0, 256], [0, -256]]) {
        g.beginPath();
        g.moveTo(x + dx, y + dy);
        g.quadraticCurveTo(x + dx + (r() - 0.5) * 8, y + dy + len / 2, x + dx, y + dy + len);
        g.stroke();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Trunk and limbs of a willow 10 m tall, tapered tubes. */
function trunkGeometry() {
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], idx: number[] = [];
  const tube = (p: number[][], rad: number[], n: number) => {
    const b = pos.length / 3;
    let v = 0;
    for (let i = 0; i < p.length; i++) {
      if (i) v += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]);
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        pos.push(p[i][0] + c * rad[i], p[i][1], p[i][2] + s * rad[i]);
        nrm.push(c, 0.15, s);
        uv.push(k / n, v / 2);
        if (i && k) idx.push(b + (i - 1) * (n + 1) + k - 1, b + i * (n + 1) + k - 1, b + i * (n + 1) + k, b + (i - 1) * (n + 1) + k - 1, b + i * (n + 1) + k, b + (i - 1) * (n + 1) + k);
      }
    }
  };
  const r = rng(5);
  tube([[0, -0.4, 0], [0.05, 0.5, 0.02], [0.18, 2.1, 0.05], [0.3, 3.3, 0]], [0.36, 0.27, 0.22, 0.17], 8);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + r() * 0.5, q = 1.5 + r() * 1.1, y = 2 + (i % 3) * 0.55;
    tube([[0.18, y, 0.04], [0.18 + Math.cos(a) * q * 0.5, y + 2, Math.sin(a) * q * 0.5], [Math.cos(a) * q, y + 4 + r(), Math.sin(a) * q], [Math.cos(a) * q * 1.5, y + 5 + r() * 1.4, Math.sin(a) * q * 1.5]], [0.14, 0.1, 0.06, 0.025], 5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** A willow's curtains (10 m tall, crown about 9 m wide): each card leaves the crown's dome outward and hangs. */
function curtainGeometry() {
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], idx: number[] = [];
  const r = rng(91), N = 40;
  for (let i = 0; i < N; i++) {
    const f = Math.sqrt((i + 0.5) / N), a = i * 2.399963, rad = 3.9 * f, top = 9.9 - 3.6 * f * f + (r() - 0.5) * 1.5;
    const len = 2.8 + 2.7 * f + r() * 1.1, face = a + (r() - 0.5) * 1.5, w = 1.2 + r() * 0.5, c = r() < 0.5 ? 0 : 0.5;
    const tx = -Math.sin(face) * w, tz = Math.cos(face) * w, ox = Math.cos(a), oz = Math.sin(a);
    // from inside the crown over its edge, then down
    const line: [number, number, number][] = [[rad * 0.75, top + 0.15, 1], [rad + 0.45, top - 0.55, 0.86], [rad + 0.75, top - 0.55 - len * 0.45, 0.45], [rad + 0.55, Math.max(0.9, top - 0.55 - len), 0]];
    const b = pos.length / 3;
    line.forEach(([d, y, v]) => {
      for (const s of [-1, 1]) {
        pos.push(ox * d + tx * s, y, oz * d + tz * s);
        const l = Math.hypot(ox * d, y - 5, oz * d) || 1;
        nrm.push((ox * d) / l, Math.max(0.25, (y - 5) / l + 0.35), (oz * d) / l);
        uv.push(c + (s < 0 ? 0.01 : 0.49), v);
      }
    });
    for (let k = 0; k < 3; k++) idx.push(b + k * 2, b + k * 2 + 1, b + k * 2 + 3, b + k * 2, b + k * 2 + 3, b + k * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

let kit: { trunk: THREE.BufferGeometry; crown: THREE.BufferGeometry; bark: THREE.MeshStandardMaterial; leaf: THREE.MeshStandardMaterial; far: THREE.MeshStandardMaterial } | null = null;

/** Geometries and materials, a part a step. */
export function* woodKit(): Generator<void, void> {
  if (kit) return;
  const leafy = (map: THREE.Texture, cut: number) => {
    const m = new THREE.MeshStandardMaterial({ map, alphaTest: cut, side: THREE.DoubleSide, roughness: 0.95 });
    m.envMapIntensity = 0.35;
    // lit by the crown's shape whichever side is seen
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    m.customProgramCacheKey = () => 'stream-wood';
    vegTint(m, willowTint());
    return m;
  };
  const curtain = yield* curtainTexture();
  yield;
  const far = yield* farTexture();
  yield;
  const bark = new THREE.MeshStandardMaterial({ map: yield* barkTexture(), roughness: 0.95 });
  bark.envMapIntensity = 0.3;
  kit = { trunk: trunkGeometry(), crown: curtainGeometry(), bark, leaf: leafy(curtain, 0.33), far: leafy(far, 0.4) };
}

const M = new THREE.Matrix4(), P = new THREE.Vector3(), R = new THREE.Quaternion(), K = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/** The willows of a piece close by. */
export function nearWood(trees: WoodTree[]): THREE.Object3D[] {
  const w = trees.filter((t) => t.kind === 0);
  if (!w.length || !kit) return [];
  const out = [new THREE.InstancedMesh(kit.trunk, kit.bark, w.length), new THREE.InstancedMesh(kit.crown, kit.leaf, w.length)];
  const c = new THREE.Color();
  w.forEach((t, i) => {
    const s = t.h / 10, f = s * (0.86 + 0.34 * ((t.r * 7.3) % 1));
    M.compose(P.set(t.x, t.y, t.z), R.setFromAxisAngle(UP, t.r * 6.283), K.set(f * (0.86 + 0.3 * ((t.r * 17.9) % 1)), s, f * (0.86 + 0.3 * ((t.r * 23.3) % 1))));
    const l = 0.8 + 0.34 * ((t.r * 13.7) % 1);
    c.setRGB(l * (0.97 + 0.12 * ((t.r * 29.1) % 1)), l, l * 0.94);
    for (const m of out) m.setMatrixAt(i, M);
    out[1].setColorAt(i, c);
  });
  for (const m of out) {
    m.castShadow = m.receiveShadow = true;
    m.computeBoundingSphere();
  }
  return out;
}

/** Crossed cards: every tree of a piece from afar (`all`), or only the poplars, which are cards close by too. */
export function cardWood(trees: WoodTree[], all: boolean): THREE.Mesh | null {
  const w = trees.filter((t) => all || t.kind === 1);
  if (!w.length || !kit) return null;
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const t of w) {
    const pop = t.kind === 1, wide = t.h * (pop ? 0.5 : 0.52 * (0.9 + 0.3 * ((t.r * 7.3) % 1))), n = pop ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const a = t.r * 6.283 + (k * Math.PI) / n, x = Math.cos(a) * wide, z = Math.sin(a) * wide, b = pos.length / 3, u = pop ? 0.5 : 0;
      for (const [s, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
        pos.push(t.x + x * s, t.y - 0.1 + t.h * 1.03 * v, t.z + z * s);
        nrm.push(Math.cos(a) * s * 0.6, 0.45 + 0.55 * v, Math.sin(a) * s * 0.6);
        uv.push(u + 0.004 + (s > 0 ? 0.492 : 0), v);
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, kit.far);
  m.receiveShadow = true;
  m.castShadow = !all;
  return m;
}
