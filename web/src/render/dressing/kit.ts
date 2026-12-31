// What a photographed place is full of (render/dressing/index.ts): a small kit the scenes are put
// together from. Every object has its own painted picture in the scene's atlas, so a scene of some
// hundred things is a handful of meshes: solid, lit, glass, leaves. Coordinates of a scene are its
// own: l along, o across, y up; Frame turns them onto the map (same handedness as x, y, z).
import * as THREE from 'three';
import { rng } from '../station';
import { PAD_ON } from '../terrain';
import { snowTop } from '../topsnow';

export type Ctx = CanvasRenderingContext2D;
export type P3 = [number, number, number];
export interface Frame { f: [number, number]; d: [number, number] }
export const onMap = (F: Frame, l: number, o: number): [number, number] => [F.f[0] + F.d[0] * l - F.d[1] * o, F.f[1] + F.d[1] * l + F.d[0] * o];
/** Heading on the map (0 = +z) of a direction (dl, do) of the frame. */
export const heading = (F: Frame, dl: number, dO: number) => Math.atan2(F.d[0] * dl - F.d[1] * dO, F.d[1] * dl + F.d[0] * dO);

/** The scene's pictures on one sheet. Tiles are painted by `paint`, one a step; edges are bled out against the mip levels. */
export class Atlas {
  readonly canvas = document.createElement('canvas');
  private g: Ctx;
  /** Shelves: top, height, how far filled. */
  private rows: { y: number; h: number; x: number }[] = [];
  private jobs: { r: [number, number, number, number]; draw: (g: Ctx, w: number, h: number, r: () => number) => void }[] = [];
  readonly tex: THREE.CanvasTexture;
  constructor(readonly size = 2048, readonly high = size) {
    this.canvas.width = size;
    this.canvas.height = high;
    this.g = this.canvas.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
  }
  /** Room for a picture of w x h pixels: its UV rectangle [u0, v0, u1, v1] (v up). */
  tile(w: number, h: number, draw: (g: Ctx, w: number, h: number, r: () => number) => void): UV {
    const P = 4;
    const W = w + 2 * P, H = h + 2 * P, last = this.rows[this.rows.length - 1], end = last ? last.y + last.h : 0;
    let q = this.rows.filter((e) => e.h >= H && e.h <= H * 1.35 && e.x + W <= this.size).sort((m, n) => m.h - n.h)[0];
    if (!q && end + H <= this.high) this.rows.push((q = { y: end, h: H, x: 0 }));
    q ??= this.rows.filter((e) => e.h >= H && e.x + W <= this.size).sort((m, n) => m.h - n.h)[0];
    if (!q) throw new Error('dressing atlas full');
    const r: [number, number, number, number] = [q.x + P, q.y + P, w, h];
    q.x += W;
    this.jobs.push({ r, draw });
    const s = this.size, t = this.high;
    return [(r[0] + 0.5) / s, 1 - (r[1] + h - 0.5) / t, (r[0] + w - 0.5) / s, 1 - (r[1] + 0.5) / t];
  }
  *paint(): Generator<void, void, void> {
    const { g } = this;
    let k = 0;
    for (const { r: [x, y, w, h], draw } of this.jobs) {
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.translate(x, y);
      draw(g, w, h, rng(4001 + 37 * k++));
      g.restore();
      const c = this.canvas;
      for (const e of [4, 3, 2, 1]) {
        g.drawImage(c, x, y, w, 1, x, y - e, w, 1);
        g.drawImage(c, x, y + h - 1, w, 1, x, y + h - 1 + e, w, 1);
        g.drawImage(c, x, y - 4, 1, h + 8, x - e, y - 4, 1, h + 8);
        g.drawImage(c, x + w - 1, y - 4, 1, h + 8, x + w - 1 + e, y - 4, 1, h + 8);
      }
      yield;
    }
    this.jobs = [];
    this.tex.needsUpdate = true;
    this.tex.onUpdate = () => queueMicrotask(() => { this.canvas.width = this.canvas.height = 0; });
  }
}
export type UV = [number, number, number, number];

export const grain = (g: Ctx, r: () => number, w: number, h: number, n: number, a = 0.18, s = 2) => {
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a * r()})` : `rgba(255,255,255,${a * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s); }
};
export const fill = (g: Ctx, c: string, w: number, h: number) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
export const text = (g: Ctx, s: string, x: number, y: number, px: number, c: string, weight = 'bold', max?: number) => {
  g.font = `${weight} ${px}px "Pretendard", "Noto Sans KR", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText(s, x, y, max);
};

/** Growing geometry in the scene's frame, a light factor per vertex (what stands in the dark under a roof). */
export class Mesher {
  P: number[] = []; N: number[] = []; U: number[] = []; C: number[] = [];
  /** `pad`: heights are over this level of the land's scale (render/terrain.ts ktaPad), not over the ground under each thing. */
  constructor(private F: Frame, private pad: number | null = null) {}
  private put(p: P3, n: P3, u: number, v: number, s: number) {
    const { f, d } = this.F;
    this.P.push(f[0] + d[0] * p[0] - d[1] * p[2], p[1], f[1] + d[1] * p[0] + d[0] * p[2]);
    this.N.push(d[0] * n[0] - d[1] * n[2], n[1], d[1] * n[0] + d[0] * n[2]);
    this.U.push(u, v);
    this.C.push(s, s, s);
  }
  /** Quad a b c d ([l, y, o], anticlockwise seen from its front), uv [u0 v0 u1 v1] from a to c. */
  quad(t: UV, a: P3, b: P3, c: P3, e: P3, s = 1, two = false, nrm?: P3) {
    const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
    let n: P3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    const m = Math.hypot(...n) || 1;
    n = nrm ?? [n[0] / m, n[1] / m, n[2] / m];
    const V: [P3, number, number][] = [[a, t[0], t[1]], [b, t[2], t[1]], [c, t[2], t[3]], [e, t[0], t[3]]];
    for (const i of [0, 1, 2, 0, 2, 3]) this.put(V[i][0], n, V[i][1], V[i][2], s);
    if (two) for (const i of [2, 1, 0, 3, 2, 0]) this.put(V[i][0], nrm ?? [-n[0], -n[1], -n[2]], V[i][1], V[i][2], s);
  }
  /**
   * Box standing on y: sl x h x so, turned by `yaw` about its middle, `pitch` about its own l axis
   * left out. Each face shows the picture once, or as much of it as `m` metres a picture allow.
   */
  box(t: UV, l: number, y: number, o: number, sl: number, h: number, so: number, yaw = 0, s = 1, m = 0) {
    const c = Math.cos(yaw), q = Math.sin(yaw), at = (a: number, b: number, e: number): P3 => [l + c * a * sl / 2 + q * e * so / 2, y + b * h, o - q * a * sl / 2 + c * e * so / 2];
    const cut = (w: number, k: number): UV => (m ? [t[0], t[1], t[0] + (t[2] - t[0]) * Math.min(1, w / m), t[1] + (t[3] - t[1]) * Math.min(1, k / m)] : t);
    this.quad(cut(sl, h), at(-1, 0, 1), at(1, 0, 1), at(1, 1, 1), at(-1, 1, 1), s);
    this.quad(cut(sl, h), at(1, 0, -1), at(-1, 0, -1), at(-1, 1, -1), at(1, 1, -1), s);
    this.quad(cut(so, h), at(1, 0, 1), at(1, 0, -1), at(1, 1, -1), at(1, 1, 1), s);
    this.quad(cut(so, h), at(-1, 0, -1), at(-1, 0, 1), at(-1, 1, 1), at(-1, 1, -1), s);
    this.quad(cut(sl, so), at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), s);
    this.quad(cut(sl, so), at(-1, 0, -1), at(1, 0, -1), at(1, 0, 1), at(-1, 0, 1), s);
  }
  /** Bar from a to b (l, y, o), w thick. */
  bar(t: UV, a: P3, b: P3, w: number, s = 1, h = w) {
    const D = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = D.length();
    if (L < 1e-3) return;
    D.divideScalar(L);
    const X = Math.abs(D.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(D).normalize(), Y = D.clone().cross(X).normalize();
    if (Math.abs(D.y) > 0.95) X.copy(Y.clone().cross(D)).normalize();
    const at = (p: P3, i: number, j: number): P3 => [p[0] + (X.x * i * w + Y.x * j * h) / 2, p[1] + (X.y * i * w + Y.y * j * h) / 2, p[2] + (X.z * i * w + Y.z * j * h) / 2];
    const R: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let k = 0; k < 4; k++) {
      const [i, j] = R[k], [m, n] = R[(k + 1) % 4];
      this.quad(t, at(a, i, j), at(a, m, n), at(b, m, n), at(b, i, j), s);
    }
    this.quad(t, at(b, 1, 1), at(b, -1, 1), at(b, -1, -1), at(b, 1, -1), s);
    this.quad(t, at(a, 1, -1), at(a, -1, -1), at(a, -1, 1), at(a, 1, 1), s);
  }
  /** Turned body about an upright axis: rings of [radius, height]; the picture once round (or `turns` times). */
  lathe(t: UV, l: number, y: number, o: number, R: [number, number][], n = 16, s = 1, a0 = 0, a1 = Math.PI * 2, squash = 1) {
    for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < n; i++) {
      const [r0, y0] = R[k], [r1, y1] = R[k + 1], A = a0 + ((a1 - a0) * i) / n, B = a0 + ((a1 - a0) * (i + 1)) / n;
      const at = (r: number, a: number, h: number): P3 => [l + Math.sin(a) * r, y + h, o + Math.cos(a) * r * squash];
      const L = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / L, nh = (y1 - y0) / L, nr = (a: number): P3 => [Math.sin(a) * nh, ny, Math.cos(a) * nh];
      const u = (v: number) => t[0] + (t[2] - t[0]) * v, q = (v: number) => t[1] + (t[3] - t[1]) * v;
      const V: [P3, P3, number, number][] = [[at(r0, A, y0), nr(A), u(i / n), q(k / (R.length - 1))], [at(r0, B, y0), nr(B), u((i + 1) / n), q(k / (R.length - 1))], [at(r1, B, y1), nr(B), u((i + 1) / n), q((k + 1) / (R.length - 1))], [at(r1, A, y1), nr(A), u(i / n), q((k + 1) / (R.length - 1))]];
      for (const j of [0, 1, 2, 0, 2, 3]) this.put(V[j][0], V[j][1], V[j][2], V[j][3], s);
    }
  }
  /** A tuft of leaf pictures: cards through a ball of radii rl, h/2, ro, lit as the ball is. */
  bush(T: UV[], l: number, y: number, o: number, rl: number, h: number, ro: number, n: number, r: () => number, s = 1, card = 0.7) {
    for (let k = 0; k < n; k++) {
      const a = r() * 6.283, e = Math.asin(Math.min(1, r() * 1.25 - 0.25)), q = 0.55 + 0.45 * r();
      const N: P3 = [Math.cos(e) * Math.cos(a), Math.max(0.12, Math.sin(e)) , Math.cos(e) * Math.sin(a)], c: P3 = [l + N[0] * rl * q, y + h * (0.42 + 0.5 * Math.sin(e) * q), o + N[2] * ro * q];
      const w = card * (0.7 + 0.6 * r()), t = a + Math.PI / 2 + (r() - 0.5) * 1.4, tip = (r() - 0.5) * 1.1, x: P3 = [Math.cos(t) * w / 2, Math.sin(tip) * w * 0.3, Math.sin(t) * w / 2], z: P3 = [N[0] * w * 0.3, w / 2, N[2] * w * 0.3];
      const p = (i: number, j: number): P3 => [c[0] + x[0] * i + z[0] * j, c[1] + x[1] * i + z[1] * j, c[2] + x[2] * i + z[2] * j];
      this.quad(T[Math.floor(r() * T.length)], p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), s * (0.55 + 0.45 * Math.max(0, N[1]) + 0.25 * q), true, [N[0] * 0.7, 0.75, N[2] * 0.7]);
    }
  }
  get empty() { return !this.P.length; }
  mesh(name: string, mat: THREE.Material, shadow = true): THREE.Mesh {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    if (this.pad !== null) geo.setAttribute('ktaPad', new THREE.Float32BufferAttribute(new Float32Array((this.P.length / 3) * 2).map((_, i) => (i % 2 ? PAD_ON : this.pad!)), 2));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    this.P = this.N = this.U = this.C = [];
    return m;
  }
}

/** The kinds of surface a scene's sheet is drawn with. */
/** See-through pictures are uploaded with colour times cover, so smaller mips do not draw a black rim round leaves; the shader divides it out. */
const rimless = <M extends THREE.MeshStandardMaterial>(m: M): M => {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ diffuseColor.rgb /= clamp(sampledDiffuseColor.a, 0.05, 1.0); }');
  };
  m.customProgramCacheKey = () => 'dress-rimless';
  return m;
};

export function sheetMats(t: THREE.Texture) {
  t.premultiplyAlpha = true;
  const base = { map: t, vertexColors: true };
  const solid = new THREE.MeshStandardMaterial({ ...base, roughness: 0.75 });
  snowTop(solid);
  return {
    solid,
    shiny: new THREE.MeshStandardMaterial({ ...base, roughness: 0.3, metalness: 0.15 }),
    glow: new THREE.MeshStandardMaterial({ ...base, emissiveMap: t, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0.4, roughness: 0.4 }),
    glass: new THREE.MeshStandardMaterial({ ...base, roughness: 0.08, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
    stain: rimless(new THREE.MeshStandardMaterial({ ...base, roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })),
    // (its cards are laid twice, once each way, both lit from above)
    leaf: rimless(new THREE.MeshStandardMaterial({ ...base, roughness: 0.85, alphaTest: 0.45 })),
  };
}

/** Leaf pictures with see-through ground: `n` blades of colours from `cols`, long and narrow (bamboo, pine) or broad. */
export const leaves = (cols: string[], n: number, len: number, wide: number, stem?: string) => (g: Ctx, w: number, h: number, r: () => number) => {
  g.clearRect(0, 0, w, h);
  if (stem) {
    g.strokeStyle = stem;
    g.lineWidth = w / 90;
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(w * (0.35 + 0.3 * r()), h * 0.95); g.quadraticCurveTo(w * r(), h * 0.5, w * (0.1 + 0.8 * r()), h * (0.08 + 0.3 * r())); g.stroke(); }
  }
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, q = Math.sqrt(r()) * 0.42;
    g.save();
    g.translate(w * (0.5 + Math.cos(a) * q), h * (0.5 + Math.sin(a) * q));
    g.rotate((r() - 0.5) * 2.6 + (r() < 0.5 ? 0 : Math.PI));
    g.fillStyle = cols[Math.floor(r() * cols.length)];
    g.beginPath();
    g.ellipse(0, 0, (w * len * (0.6 + 0.6 * r())) / 2, (w * wide * (0.6 + 0.6 * r())) / 2, 0, 0, 7);
    g.fill();
    g.restore();
  }
};
