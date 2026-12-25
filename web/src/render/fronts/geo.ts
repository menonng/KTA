// Merged geometry for the surveyed fronts: quads, boxes, tubes and prisms written into plain
// arrays in the frame of a wall (u along it, left to right as the street sees it; y up; o out
// towards the street), each vertex with a texture layer, a tint, baked shade and its own light.
import * as THREE from 'three';
import { SCALE } from './tex';
import { PAD_ON } from '../terrain';

export type P3 = [number, number, number];
const col = new Map<string, [number, number, number]>();
export function rgb(c: string): [number, number, number] {
  let v = col.get(c);
  if (!v) {
    const n = parseInt(c.slice(1), 16);
    col.set(c, (v = [n >> 16, (n >> 8) & 255, n & 255]));
  }
  return v;
}

export interface Mat {
  l: number;
  c?: string;
  /** Light of its own: 1 a lit shop's wall, 2-4 lamps and tubes. */
  glow?: number;
  /** Baked shade. */
  ao?: number;
}

export class MB {
  P: number[] = [];
  N: number[] = [];
  T: number[] = [];
  C: number[] = [];
  L: number[] = [];
  D: number[] = [];
  I: number[] = [];
  // frame
  private ox = 0; private oz = 0; private nx = 0; private nz = 1; private y0 = 0;
  pad = 0;
  padded = false;
  private l = 0; private c: [number, number, number] = [255, 255, 255]; private glow = 0; private sc = 1;

  /** The frame: origin (world x, z), outward normal, height of y = 0 over the pad. */
  frame(ox: number, oz: number, nx: number, nz: number, y0 = 0) {
    this.ox = ox; this.oz = oz; this.nx = nx; this.nz = nz; this.y0 = y0;
    return this;
  }
  get at() {
    return { ox: this.ox, oz: this.oz, nx: this.nx, nz: this.nz, y0: this.y0 };
  }
  /** Run `f` in a frame moved to (u, y, o) of this one and turned by `yaw`. */
  sub(u: number, y: number, o: number, yaw: number, f: () => void) {
    const s = this.at, c = Math.cos(yaw), q = Math.sin(yaw), tx = s.nz, tz = -s.nx;
    this.ox = s.ox + tx * u + s.nx * o;
    this.oz = s.oz + tz * u + s.nz * o;
    this.nx = s.nx * c + tx * q;
    this.nz = s.nz * c + tz * q;
    this.y0 = s.y0 + y;
    f();
    this.frame(s.ox, s.oz, s.nx, s.nz, s.y0);
  }
  /** World x, z of (u, o). */
  xz(u: number, o: number): [number, number] {
    return [this.ox + this.nz * u + this.nx * o, this.oz - this.nx * u + this.nz * o];
  }
  m(m: Mat) {
    const c = rgb(m.c ?? '#ffffff'), a = m.ao ?? 1;
    this.l = m.l;
    this.c = [c[0] * a, c[1] * a, c[2] * a];
    this.glow = m.glow ?? 0;
    this.sc = SCALE[m.l] ?? 1;
    return this;
  }
  private v(p: P3, n: P3, t: [number, number], ao = 1) {
    const [x, z] = this.xz(p[0], p[2]);
    this.P.push(x, p[1] + this.y0, z);
    this.N.push(this.nz * n[0] + this.nx * n[2], n[1], -this.nx * n[0] + this.nz * n[2]);
    this.T.push(t[0], t[1]);
    this.C.push(this.c[0] * ao, this.c[1] * ao, this.c[2] * ao);
    this.L.push(this.l, Math.min(255, this.glow * 40));
    this.D.push(this.padded ? this.pad : 0, this.padded ? PAD_ON : 0);
    return this.P.length / 3 - 1;
  }
  /** A quad (counter-clockwise from the front); without `t`, mapped in metres. ao: shade at the four corners. */
  quad(a: P3, b: P3, c: P3, d: P3, t?: [number, number][], ao?: number[]) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n: P3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...n) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    const A = n.map(Math.abs);
    const k = 1 / this.sc;
    const uv = (p: P3): [number, number] => (A[1] > A[0] && A[1] > A[2] ? [p[0] * k, p[2] * k] : A[0] > A[2] ? [p[2] * k, p[1] * k] : [p[0] * k, p[1] * k]);
    const q = [a, b, c, d].map((p, i) => this.v(p, n, t ? t[i] : uv(p), ao ? ao[i] : 1));
    this.I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    return this;
  }
  /** Upright face looking out (dir 1) or in (dir -1) at depth o; `t`: u0, v0, u1, v1. */
  face(u0: number, y0: number, u1: number, y1: number, o: number, t?: [number, number, number, number], dir = 1, ao?: [number, number]) {
    const uv: [number, number][] | undefined = t && [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]];
    const s = ao && [ao[0], ao[0], ao[1], ao[1]];
    return dir > 0 ? this.quad([u0, y0, o], [u1, y0, o], [u1, y1, o], [u0, y1, o], uv, s) : this.quad([u1, y0, o], [u0, y0, o], [u0, y1, o], [u1, y1, o], uv, s);
  }
  /** Upright face across the wall at u, from o0 (in) to o1 (out), looking to +u (dir 1) or -u. */
  side(u: number, y0: number, y1: number, o0: number, o1: number, dir: number, t?: [number, number, number, number], ao?: [number, number]) {
    const uv: [number, number][] | undefined = t && [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]];
    // ao: at o0, at o1
    return dir > 0
      ? this.quad([u, y0, o1], [u, y0, o0], [u, y1, o0], [u, y1, o1], uv, ao && [ao[1], ao[0], ao[0], ao[1]])
      : this.quad([u, y0, o0], [u, y0, o1], [u, y1, o1], [u, y1, o0], uv, ao && [ao[0], ao[1], ao[1], ao[0]]);
  }
  /** Level face at y looking up (dir 1) or down. */
  flat(u0: number, u1: number, o0: number, o1: number, y: number, dir = 1, t?: [number, number, number, number], ao?: [number, number]) {
    const uv: [number, number][] | undefined = t && [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]];
    return dir > 0
      ? this.quad([u0, y, o1], [u1, y, o1], [u1, y, o0], [u0, y, o0], uv, ao && [ao[1], ao[1], ao[0], ao[0]])
      : this.quad([u0, y, o0], [u1, y, o0], [u1, y, o1], [u0, y, o1], uv, ao && [ao[0], ao[0], ao[1], ao[1]]);
  }
  /** A box; `skip` faces: f(ront) b(ack) l r t(op) d(own). `front`: the front face's picture. */
  box(u0: number, y0: number, o0: number, u1: number, y1: number, o1: number, skip = '', front?: { m: Mat; t?: [number, number, number, number] }) {
    const has = (k: string) => !skip.includes(k);
    if (has('b')) this.face(u0, y0, u1, y1, o0, undefined, -1);
    if (has('l')) this.side(u0, y0, y1, o0, o1, -1);
    if (has('r')) this.side(u1, y0, y1, o0, o1, 1);
    if (has('t')) this.flat(u0, u1, o0, o1, y1);
    if (has('d')) this.flat(u0, u1, o0, o1, y0, -1);
    if (front) {
      const s = [this.l, this.c, this.glow, this.sc] as const;
      this.m(front.m).face(u0, y0, u1, y1, o1, front.t);
      [this.l, this.c, this.glow, this.sc] = s;
    } else if (has('f')) this.face(u0, y0, u1, y1, o1);
    return this;
  }
  /** A bar of square section along a line. */
  bar(a: P3, b: P3, r: number) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const up = Math.abs(d.y) > 0.9 * d.length() ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const s = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(r), w = new THREE.Vector3().crossVectors(s, d).normalize().multiplyScalar(r);
    const q = (p: P3, i: number, j: number): P3 => [p[0] + s.x * i + w.x * j, p[1] + s.y * i + w.y * j, p[2] + s.z * i + w.z * j];
    const C = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
    for (let k = 0; k < 4; k++) {
      const [i, j] = C[k], [e, f] = C[(k + 1) % 4];
      this.quad(q(a, i, j), q(b, i, j), q(b, e, f), q(a, e, f));
    }
    return this;
  }
  /** A round tube through points. */
  tube(path: P3[], r: number, segs = 6) {
    const V = path.map((p) => new THREE.Vector3(...p));
    let prev: P3[] | null = null, n0 = new THREE.Vector3(0.31, 0.9, 0.2);
    for (let k = 0; k < V.length; k++) {
      const t = new THREE.Vector3().subVectors(V[Math.min(V.length - 1, k + 1)], V[Math.max(0, k - 1)]).normalize();
      const n = n0.clone().sub(t.clone().multiplyScalar(n0.dot(t))).normalize(), b = new THREE.Vector3().crossVectors(t, n);
      n0 = n;
      const ring: P3[] = [];
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * 6.28318, p = V[k].clone().addScaledVector(n, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r);
        ring.push([p.x, p.y, p.z]);
      }
      if (prev) for (let i = 0; i < segs; i++) this.quad(prev[i], prev[i + 1], ring[i + 1], ring[i]);
      prev = ring;
    }
    return this;
  }
  /** Prism of a rounded outline: rings (y, half width, half depth) of `segs` sides about (u, o). */
  rings(u: number, o: number, prof: [number, number, number][], segs = 8) {
    for (let k = 0; k + 1 < prof.length; k++) {
      const [y0, a0, b0] = prof[k], [y1, a1, b1] = prof[k + 1];
      for (let i = 0; i < segs; i++) {
        const p = (i / segs) * 6.28318, q = ((i + 1) / segs) * 6.28318;
        this.quad([u + Math.sin(p) * a0, y0, o + Math.cos(p) * b0], [u + Math.sin(q) * a0, y0, o + Math.cos(q) * b0], [u + Math.sin(q) * a1, y1, o + Math.cos(q) * b1], [u + Math.sin(p) * a1, y1, o + Math.cos(p) * b1]);
      }
    }
    return this;
  }
  /** A level polygon in world x, z at height y over the pad, looking up. */
  poly(pts: readonly [number, number][], y: number) {
    const k = 1 / this.sc, base = this.P.length / 3;
    for (const [x, z] of pts) {
      this.P.push(x, y, z);
      this.N.push(0, 1, 0);
      this.T.push(x * k, z * k);
      this.C.push(...this.c);
      this.L.push(this.l, Math.min(255, this.glow * 40));
      this.D.push(this.padded ? this.pad : 0, this.padded ? PAD_ON : 0);
    }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
      const [ax, az] = pts[a], [bx, bz] = pts[b], [cx, cz] = pts[c];
      const up = (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0;
      this.I.push(base + a, base + (up ? b : c), base + (up ? c : b));
    }
    return this;
  }
  get tris() {
    return this.I.length / 3;
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.P.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.N, (v) => Math.round(v * 127)), 3, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.T, 2));
    const q = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) (q[i * 4] = this.C[i * 3]), (q[i * 4 + 1] = this.C[i * 3 + 1]), (q[i * 4 + 2] = this.C[i * 3 + 2]), (q[i * 4 + 3] = this.L[i * 2 + 1]);
    g.setAttribute('aTint', new THREE.BufferAttribute(q, 4, true));
    const l = new Float32Array(n);
    for (let i = 0; i < n; i++) l[i] = this.L[i * 2];
    g.setAttribute('aLay', new THREE.BufferAttribute(l, 1));
    if (this.padded) g.setAttribute('ktaPad', new THREE.Float32BufferAttribute(this.D, 2));
    g.setIndex(n < 65536 ? new THREE.Uint16BufferAttribute(this.I, 1) : new THREE.Uint32BufferAttribute(this.I, 1));
    g.computeBoundingSphere();
    return g;
  }
}
