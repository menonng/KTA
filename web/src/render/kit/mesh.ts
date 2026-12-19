// Geometry builder for the kitbash parts. Every vertex carries, besides position and normal:
//   uv       texture coordinates (metres, or 0..1 on decal faces)
//   aAnchor  stretch anchor: the instance's size (aKS.xyz) times aAnchor is added to the
//            position, so one part fits any window, wall run or pipe length while its profiles
//            keep their real thickness (a 9-slice in 3D)
//   aM       x = texture layer, y = UV mode (0 box-projected from the stretched position,
//            1 explicit uv, 2 explicit u with v = stretched height, 3 explicit uv and a lamp
//            glowing after dark: the instance's size z says off 0, warm 1, cool white 2 (only
//            for fixed-size parts, whose anchors are zero); +10: the instance's layer
//            offset applies), z = part bit (0 always drawn, k: drawn when bit k-1 of the
//            instance's part mask is set), w = baked occlusion (darkens crevices and undersides)

import * as THREE from 'three';

type V3 = [number, number, number];

export interface Style {
  layer: number;
  mode: number;
  part: number;
  ao: number;
}

export class KB {
  private P: number[] = [];
  private N: number[] = [];
  private U: number[] = [];
  private A: number[] = [];
  private M: number[] = [];
  private I: number[] = [];
  private st: Style = { layer: 0, mode: 0, part: 0, ao: 1 };
  private mats: THREE.Matrix4[] = [];
  private cur: THREE.Matrix4 | null = null;
  private nrm = new THREE.Matrix3();
  private tv = new THREE.Vector3();

  /** Change the style of the vertices that follow. */
  s(o: Partial<Style>) {
    Object.assign(this.st, o);
    return this;
  }
  get style() {
    return { ...this.st };
  }
  /** Push a transform (applied to positions and normals, not to anchors). */
  push(m: THREE.Matrix4) {
    this.mats.push(this.cur ? this.cur.clone() : new THREE.Matrix4());
    this.cur = this.cur ? this.cur.clone().multiply(m) : m.clone();
    this.nrm.getNormalMatrix(this.cur);
    return this;
  }
  pop() {
    const m = this.mats.pop()!;
    this.cur = this.mats.length || !m.equals(new THREE.Matrix4()) ? m : null;
    if (this.cur) this.nrm.getNormalMatrix(this.cur);
    return this;
  }
  /** Translate, then rotate about y (yaw), x (pitch) and z (roll), as a pushed transform. */
  at(p: V3, yaw = 0, pitch = 0, roll = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
    m.setPosition(p[0], p[1], p[2]);
    return this.push(m);
  }

  v(p: V3, n: V3, uv: [number, number] = [0, 0], a: V3 = [0, 0, 0], ao = 1) {
    let x = p[0], y = p[1], z = p[2], nx = n[0], ny = n[1], nz = n[2];
    if (this.cur) {
      this.tv.set(x, y, z).applyMatrix4(this.cur);
      x = this.tv.x;
      y = this.tv.y;
      z = this.tv.z;
      this.tv.set(nx, ny, nz).applyMatrix3(this.nrm).normalize();
      nx = this.tv.x;
      ny = this.tv.y;
      nz = this.tv.z;
    }
    this.P.push(x, y, z);
    this.N.push(nx, ny, nz);
    this.U.push(uv[0], uv[1]);
    this.A.push(a[0], a[1], a[2]);
    this.M.push(this.st.layer, this.st.mode, this.st.part, this.st.ao * ao);
    return this.P.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) {
    this.I.push(a, b, c);
  }
  quad(a: number, b: number, c: number, d: number) {
    this.I.push(a, b, c, a, c, d);
  }

  /**
   * Axis-aligned box from corner p0 to p1, anchors a0 / a1 at those corners. `skip`: faces left
   * out ('x' -x, 'X' +x, 'y', 'Y', 'z', 'Z'). `decal`: one face mapped 0..1 (mode 1) with layer
   * `decalLayer`. `aoBottom`: occlusion at the lower vertices.
   */
  box(p0: V3, p1: V3, o: { a0?: V3; a1?: V3; skip?: string; decal?: string; decalLayer?: number; aoBottom?: number; uv?: [number, number, number, number] } = {}) {
    const a0 = o.a0 ?? [0, 0, 0], a1 = o.a1 ?? [0, 0, 0];
    const skip = o.skip ?? '';
    const aoB = o.aoBottom ?? 1;
    const c = (i: number, j: number, k: number): [V3, V3] => [
      [i ? p1[0] : p0[0], j ? p1[1] : p0[1], k ? p1[2] : p0[2]],
      [i ? a1[0] : a0[0], j ? a1[1] : a0[1], k ? a1[2] : a0[2]],
    ];
    // face: key, normal, 4 corners (i,j,k) counter-clockwise seen from outside
    const faces: [string, V3, [number, number, number][]][] = [
      ['Z', [0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
      ['z', [0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
      ['X', [1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
      ['x', [-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
      ['Y', [0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
      ['y', [0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
    ];
    const saved = this.style;
    for (const [key, n, cs] of faces) {
      if (skip.includes(key)) continue;
      const decal = o.decal === key;
      if (decal) this.s({ layer: o.decalLayer ?? saved.layer, mode: 1 });
      const uvr = o.uv ?? [0, 0, 1, 1];
      const uvs: [number, number][] = [[uvr[0], uvr[1]], [uvr[2], uvr[1]], [uvr[2], uvr[3]], [uvr[0], uvr[3]]];
      const ids = cs.map(([i, j, k], q) => {
        const [p, a] = c(i, j, k);
        return this.v(p, n, decal ? uvs[q] : [p[0], p[1]], a, j ? 1 : key === 'Y' ? 1 : aoB);
      });
      this.quad(ids[0], ids[1], ids[2], ids[3]);
      if (decal) this.s(saved);
    }
    return this;
  }

  /**
   * Cylinder or cone along +y from `b` (base centre): radii r0 at the base and r1 at the top,
   * height h, `segs` sides. UVs: u around (metres, or `uRep` repeats when given), v = height in
   * metres (or v0..v1). Anchors a0 / a1 for the base and top rings. caps: bit 0 base, bit 1 top.
   */
  cyl(b: V3, r0: number, r1: number, h: number, segs: number, o: { caps?: number; a0?: V3; a1?: V3; uRep?: number; v0?: number; v1?: number; ao0?: number; ao1?: number; phase?: number; arc?: number } = {}) {
    const caps = o.caps ?? 3;
    const a0 = o.a0 ?? [0, 0, 0], a1 = o.a1 ?? [0, 0, 0];
    const arc = o.arc ?? Math.PI * 2;
    const ph = o.phase ?? 0;
    const full = arc >= Math.PI * 2 - 1e-6;
    const slope = (r0 - r1) / Math.max(h, 1e-4);
    const ring0: number[] = [], ring1: number[] = [];
    const n = full ? segs : segs;
    for (let i = 0; i <= n; i++) {
      const t = i / segs, ang = ph + t * arc;
      const cx = Math.cos(ang), cz = Math.sin(ang);
      const len = Math.hypot(1, slope);
      const nn: V3 = [cx / len, slope / len, cz / len];
      const u = o.uRep !== undefined ? t * o.uRep : t * arc * (r0 + r1) * 0.5;
      ring0.push(this.v([b[0] + cx * r0, b[1], b[2] + cz * r0], nn, [u, o.v0 ?? b[1]], a0, o.ao0 ?? 1));
      ring1.push(this.v([b[0] + cx * r1, b[1] + h, b[2] + cz * r1], nn, [u, o.v1 ?? b[1] + h], a1, o.ao1 ?? 1));
    }
    for (let i = 0; i < n; i++) this.quad(ring0[i], ring1[i], ring1[i + 1], ring0[i + 1]);
    if (caps & 1 && r0 > 0) this.disc(b, r0, segs, -1, a0, ph, arc);
    if (caps & 2 && r1 > 0) this.disc([b[0], b[1] + h, b[2]], r1, segs, 1, a1, ph, arc);
    return this;
  }
  /** Flat disc facing +y (dir 1) or -y (dir -1). */
  disc(c: V3, r: number, segs: number, dir: number, a: V3 = [0, 0, 0], ph = 0, arc = Math.PI * 2) {
    const n: V3 = [0, dir, 0];
    const mid = this.v(c, n, [c[0], c[2]], a);
    const ids: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const ang = ph + (i / segs) * arc;
      const p: V3 = [c[0] + Math.cos(ang) * r, c[1], c[2] + Math.sin(ang) * r];
      ids.push(this.v(p, n, [p[0], p[2]], a));
    }
    for (let i = 0; i < segs; i++) {
      if (dir > 0) this.tri(mid, ids[i + 1], ids[i]);
      else this.tri(mid, ids[i], ids[i + 1]);
    }
    return this;
  }
  /** Surface of revolution about +y through `b`: profile of (radius, height) pairs, bottom up. */
  lathe(b: V3, prof: [number, number][], segs: number, o: { uRep?: number; arc?: number; phase?: number; a?: V3 } = {}) {
    const arc = o.arc ?? Math.PI * 2, ph = o.phase ?? 0;
    const rings: number[][] = [];
    let vAcc = 0;
    for (let k = 0; k < prof.length; k++) {
      const [r, y] = prof[k];
      const pr = prof[Math.max(0, k - 1)], nx = prof[Math.min(prof.length - 1, k + 1)];
      // profile normal from the neighbours (dr, dy) -> (dy, -dr)
      let dr = nx[0] - pr[0], dy = nx[1] - pr[1];
      const l = Math.hypot(dr, dy) || 1;
      dr /= l;
      dy /= l;
      if (k > 0) vAcc += Math.hypot(r - prof[k - 1][0], y - prof[k - 1][1]);
      const ring: number[] = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs, ang = ph + t * arc;
        const cx = Math.cos(ang), cz = Math.sin(ang);
        ring.push(this.v([b[0] + cx * r, b[1] + y, b[2] + cz * r], [cx * dy, -dr, cz * dy], [o.uRep !== undefined ? t * o.uRep : t * arc * Math.max(r, 0.05), vAcc], o.a));
      }
      rings.push(ring);
    }
    for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < segs; i++) this.quad(rings[k][i], rings[k + 1][i], rings[k + 1][i + 1], rings[k][i + 1]);
    return this;
  }
  /** A round tube swept along a polyline (cables, bent pipes, coils). */
  tube(path: V3[], r: number, segs: number, o: { a?: V3[] } = {}) {
    const rings: number[][] = [];
    let prevN = new THREE.Vector3();
    let vAcc = 0;
    for (let k = 0; k < path.length; k++) {
      const p = new THREE.Vector3(...path[k]);
      const t = new THREE.Vector3()
        .subVectors(new THREE.Vector3(...path[Math.min(path.length - 1, k + 1)]), new THREE.Vector3(...path[Math.max(0, k - 1)]))
        .normalize();
      if (k === 0) {
        prevN = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      }
      if (k > 0) vAcc += p.distanceTo(new THREE.Vector3(...path[k - 1]));
      // parallel transport of the frame
      const nrm = prevN.clone().sub(t.clone().multiplyScalar(prevN.dot(t))).normalize();
      const bin = new THREE.Vector3().crossVectors(t, nrm);
      prevN = nrm;
      const ring: number[] = [];
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const d = nrm.clone().multiplyScalar(Math.cos(ang)).add(bin.clone().multiplyScalar(Math.sin(ang)));
        ring.push(this.v([p.x + d.x * r, p.y + d.y * r, p.z + d.z * r], [d.x, d.y, d.z], [(i / segs) * Math.PI * 2 * r, vAcc], o.a?.[k] ?? [0, 0, 0]));
      }
      rings.push(ring);
    }
    for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < segs; i++) this.quad(rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i]);
    return this;
  }
  /** A flat quad (two-sided when `both`): corners counter-clockwise from outside. */
  plane(p: V3[], n: V3, uv: [number, number][], both = false, a?: V3[]) {
    const ids = p.map((q, i) => this.v(q, n, uv[i], a?.[i]));
    this.quad(ids[0], ids[1], ids[2], ids[3]);
    if (both) {
      const m: V3 = [-n[0], -n[1], -n[2]];
      const jd = p.map((q, i) => this.v(q, m, uv[i], a?.[i]));
      this.quad(jd[0], jd[3], jd[2], jd[1]);
    }
    return this;
  }

  get triangles() {
    return this.I.length / 3;
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setAttribute('aAnchor', new THREE.Float32BufferAttribute(this.A, 3));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(this.M, 4));
    const nv = this.P.length / 3;
    g.setIndex(nv < 65536 ? new THREE.Uint16BufferAttribute(this.I, 1) : new THREE.Uint32BufferAttribute(this.I, 1));
    return g;
  }
}
