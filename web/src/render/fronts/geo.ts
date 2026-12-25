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
  // (typed from the start: turning plain arrays over at the end took 20 ms in one go)
  private cap = 512;
  private icap = 1024;
  private pos = new Float32Array(this.cap * 3);
  private nor = new Int8Array(this.cap * 3);
  private uv = new Float32Array(this.cap * 2);
  private tint = new Uint8Array(this.cap * 4);
  private lay = new Float32Array(this.cap);
  private lift = new Float32Array(this.cap * 2);
  private idx = new Uint32Array(this.icap);
  private n = 0;
  private ni = 0;
  // frame
  private ox = 0; private oz = 0; private nx = 0; private nz = 1; private y0 = 0;
  pad = 0;
  /** The bay everything from now on belongs to: middle x, z and half width (city.ts); it gives way to a walk-in room. */
  bay: [number, number, number] | null = null;
  private bays: Float32Array | null = null;
  padded = false;
  /** Light falling on everything put in from now on (goods before a lit shop). */
  lit = 0;
  private l = 0; private c: [number, number, number] = [255, 255, 255]; private glow = 0; private sc = 1;

  /** Behind this wall (its left end, normal, length) everything leans along the walls beside it: by
   * `l` metres to the right a metre in at the left end, `r` at the right one. Null: square. */
  lean: { x: number; z: number; nx: number; nz: number; len: number; l: number; r: number } | null = null;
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
    this.glow = Math.max(m.glow ?? 0, this.lit);
    this.sc = SCALE[m.l] ?? 1;
    return this;
  }
  private v(p: P3, n: P3, t: [number, number], ao = 1) {
    const [x, z] = this.xz(p[0], p[2]);
    return this.vert(x, p[1] + this.y0, z, this.nz * n[0] + this.nx * n[2], n[1], -this.nx * n[0] + this.nz * n[2], t[0], t[1], ao);
  }
  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, ao: number) {
    if (this.n === this.cap) this.room(this.cap * 2, this.icap);
    const w = this.lean;
    if (w) {
      const dx = x - w.x, dz = z - w.z, d = -(dx * w.nx + dz * w.nz);
      if (d > 0.05) {
        const t = Math.max(0, Math.min(1, (dx * w.nz - dz * w.nx) / w.len)), s = d * (w.l + (w.r - w.l) * t);
        x += w.nz * s;
        z -= w.nx * s;
      }
    }
    const i = this.n++, c = this.c;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.nor[i * 3] = Math.round(nx * 127); this.nor[i * 3 + 1] = Math.round(ny * 127); this.nor[i * 3 + 2] = Math.round(nz * 127);
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = v;
    this.tint[i * 4] = c[0] * ao; this.tint[i * 4 + 1] = c[1] * ao; this.tint[i * 4 + 2] = c[2] * ao; this.tint[i * 4 + 3] = Math.min(255, this.glow * 40);
    this.lay[i] = this.l;
    if (this.bay) {
      this.bays ??= new Float32Array(this.cap * 3);
      this.bays[i * 3] = this.bay[0]; this.bays[i * 3 + 1] = this.bay[1]; this.bays[i * 3 + 2] = this.bay[2];
    }
    if (this.padded) (this.lift[i * 2] = this.pad), (this.lift[i * 2 + 1] = PAD_ON);
    return i;
  }
  private tri(a: number, b: number, c: number) {
    if (this.ni + 3 > this.icap) this.room(this.cap, this.icap * 2);
    this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c;
  }
  private room(cap: number, icap: number) {
    const g = <T extends Float32Array | Int8Array | Uint8Array | Uint32Array>(a: T, n: number): T => {
      const b = new (a.constructor as new (n: number) => T)(n);
      b.set(a);
      return b;
    };
    if (cap > this.cap) {
      this.pos = g(this.pos, cap * 3); this.nor = g(this.nor, cap * 3); this.uv = g(this.uv, cap * 2);
      this.tint = g(this.tint, cap * 4); this.lay = g(this.lay, cap); this.lift = g(this.lift, cap * 2);
      if (this.bays) this.bays = g(this.bays, cap * 3);
      this.cap = cap;
    }
    if (icap > this.icap) (this.idx = g(this.idx, icap)), (this.icap = icap);
  }
  /** Everything of `o` after what is here. */
  append(o: MB) {
    const n = this.n + o.n, ni = this.ni + o.ni;
    this.room(Math.max(this.cap, n), Math.max(this.icap, ni));
    this.pos.set(o.pos.subarray(0, o.n * 3), this.n * 3); this.nor.set(o.nor.subarray(0, o.n * 3), this.n * 3); this.uv.set(o.uv.subarray(0, o.n * 2), this.n * 2);
    this.tint.set(o.tint.subarray(0, o.n * 4), this.n * 4); this.lay.set(o.lay.subarray(0, o.n), this.n); this.lift.set(o.lift.subarray(0, o.n * 2), this.n * 2);
    if (o.bays) (this.bays ??= new Float32Array(this.cap * 3)).set(o.bays.subarray(0, o.n * 3), this.n * 3);
    for (let i = 0; i < o.ni; i++) this.idx[this.ni + i] = o.idx[i] + this.n;
    this.n = n;
    this.ni = ni;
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
    this.tri(q[0], q[1], q[2]);
    this.tri(q[0], q[2], q[3]);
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
    const k = 1 / this.sc, base = this.n;
    for (const [x, z] of pts) this.vert(x, y, z, 0, 1, 0, x * k, z * k, 1);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
      const [ax, az] = pts[a], [bx, bz] = pts[b], [cx, cz] = pts[c];
      const up = (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0;
      this.tri(base + a, base + (up ? b : c), base + (up ? c : b));
    }
    return this;
  }
  get tris() {
    return this.ni / 3;
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, n * 3), 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2));
    g.setAttribute('aTint', new THREE.BufferAttribute(this.tint.slice(0, n * 4), 4, true));
    g.setAttribute('aLay', new THREE.BufferAttribute(this.lay.slice(0, n), 1));
    if (this.bays) g.setAttribute('aBay', new THREE.BufferAttribute(this.bays.slice(0, n * 3), 3));
    if (this.padded) g.setAttribute('ktaPad', new THREE.BufferAttribute(this.lift.slice(0, n * 2), 2));
    const idx = this.idx.subarray(0, this.ni);
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(idx) : idx.slice(), 1));
    g.computeBoundingSphere();
    return g;
  }
}
