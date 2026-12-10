// A people model's body as clothes see it (render/garment/*): one LOD of one HumanKind in its rest
// pose, welded (UV seams joined) with smooth normals, every vertex placed on the body's own
// scales: torso (0 hip joint .. 1 neck joint), arm (0 shoulder .. 1 wrist), leg (0 hip .. 1 ankle),
// and how much of it belongs to an arm, a leg, the head. Nothing here is protagonist-only: the
// crowd's bodies are read the same way (render/garment/crowd.ts).
import * as THREE from 'three';
import type { HumanKind } from '../humans';

export const NB = 20;
const ARM = [[7, 8, 9], [11, 12, 13]];
const LEG = [[14, 15, 16], [17, 18, 19]];

const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export { sstep };

export class Body {
  /** Original vertex -> welded vertex. */
  readonly vmap: Int32Array;
  readonly nv: number;
  readonly nw: number;
  readonly pos: Float32Array;
  readonly nrm: Float32Array;
  /** Dense skin weights, NB per welded vertex. */
  readonly w: Float32Array;
  /** Welded triangles of this LOD. */
  readonly tri: Uint32Array;
  readonly armW: Float32Array;
  readonly legW: Float32Array;
  readonly headW: Float32Array;
  /** Side of the body: 0 left (+x), 1 right. */
  readonly side: Uint8Array;
  readonly a: Float32Array;
  readonly l: Float32Array;
  readonly nbr: Int32Array[];
  // Measures (rest pose, model space).
  readonly hipY: number;
  readonly neckY: number;
  readonly torsoLen: number;
  readonly armLen: number;
  readonly legLen: number;
  readonly neck: THREE.Vector3;
  readonly cz: number;
  readonly headTop: number;
  readonly head: THREE.Vector3;
  readonly kneeY: number;
  readonly piv: THREE.Vector3[] = [];

  constructor(readonly kind: HumanKind, readonly lod: number) {
    const g = kind.lods[lod];
    const P = g.getAttribute('position') as THREE.BufferAttribute;
    const bones = g.getAttribute('aBones') as THREE.BufferAttribute;
    const wts = g.getAttribute('aWeights') as THREE.BufferAttribute;
    const idx = g.getIndex()!;
    const nv = (this.nv = P.count);
    for (let b = 0; b < NB; b++) this.piv.push(kind.pivot(b));
    // Weld by position (0.5 mm).
    const vmap = (this.vmap = new Int32Array(nv).fill(-1));
    const used = new Uint8Array(nv);
    for (let i = 0; i < idx.count; i++) used[idx.getX(i)] = 1;
    const key = new Map<string, number>();
    const first: number[] = [];
    for (let i = 0; i < nv; i++) {
      const k = `${Math.round(P.getX(i) * 2000)},${Math.round(P.getY(i) * 2000)},${Math.round(P.getZ(i) * 2000)}`;
      let id = key.get(k);
      if (id === undefined) {
        id = first.length;
        key.set(k, id);
        first.push(i);
      }
      vmap[i] = id;
    }
    const nw = (this.nw = first.length);
    const pos = (this.pos = new Float32Array(nw * 3));
    const w = (this.w = new Float32Array(nw * NB));
    const cnt = new Float32Array(nw);
    for (let i = 0; i < nv; i++) {
      const id = vmap[i];
      if (cnt[id] === 0) {
        pos[id * 3] = P.getX(i);
        pos[id * 3 + 1] = P.getY(i);
        pos[id * 3 + 2] = P.getZ(i);
      }
      cnt[id]++;
      for (let k = 0; k < 4; k++) {
        const wt = wts.getComponent(i, k);
        if (wt > 0) w[id * NB + bones.getComponent(i, k)] += wt;
      }
    }
    for (let id = 0; id < nw; id++) {
      let s = 0;
      for (let b = 0; b < NB; b++) s += w[id * NB + b];
      if (s > 0) for (let b = 0; b < NB; b++) w[id * NB + b] /= s;
    }
    // Triangles (welded), area-weighted normals, neighbours.
    const tris: number[] = [];
    const nrm = (this.nrm = new Float32Array(nw * 3));
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
    const nb = Array.from({ length: nw }, () => new Set<number>());
    for (let i = 0; i < idx.count; i += 3) {
      const a = vmap[idx.getX(i)], b = vmap[idx.getX(i + 1)], c = vmap[idx.getX(i + 2)];
      if (a === b || b === c || a === c) continue;
      tris.push(a, b, c);
      e1.set(pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]);
      e2.set(pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]);
      fn.crossVectors(e1, e2);
      for (const v of [a, b, c]) {
        nrm[v * 3] += fn.x;
        nrm[v * 3 + 1] += fn.y;
        nrm[v * 3 + 2] += fn.z;
      }
      nb[a].add(b).add(c);
      nb[b].add(a).add(c);
      nb[c].add(a).add(b);
    }
    this.tri = Uint32Array.from(tris);
    for (let v = 0; v < nw; v++) {
      const l = Math.hypot(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]) || 1;
      nrm[v * 3] /= l;
      nrm[v * 3 + 1] /= l;
      nrm[v * 3 + 2] /= l;
    }
    this.nbr = nb.map((s) => Int32Array.from(s));
    void used;
    // Body scales.
    const pv = this.piv;
    this.hipY = (pv[14].y + pv[17].y) / 2;
    this.neckY = pv[4].y;
    this.torsoLen = this.neckY - this.hipY;
    this.armLen = pv[7].distanceTo(pv[9]);
    this.legLen = pv[14].distanceTo(pv[16]);
    this.neck = pv[4].clone();
    this.cz = pv[2].z;
    this.kneeY = (pv[15].y + pv[18].y) / 2;
    this.armW = new Float32Array(nw);
    this.legW = new Float32Array(nw);
    this.headW = new Float32Array(nw);
    this.side = new Uint8Array(nw);
    this.a = new Float32Array(nw);
    this.l = new Float32Array(nw);
    let top = -1;
    const hc = new THREE.Vector3();
    let hn = 0;
    const seg = (p: THREE.Vector3, s: THREE.Vector3, e: THREE.Vector3) => {
      const dx = e.x - s.x, dy = e.y - s.y, dz = e.z - s.z;
      return ((p.x - s.x) * dx + (p.y - s.y) * dy + (p.z - s.z) * dz) / (dx * dx + dy * dy + dz * dz);
    };
    const p = new THREE.Vector3();
    for (let v = 0; v < nw; v++) {
      const o = v * NB;
      const aL = w[o + 7] + w[o + 8] + w[o + 9], aR = w[o + 11] + w[o + 12] + w[o + 13];
      const lL = w[o + 14] + w[o + 15] + w[o + 16], lR = w[o + 17] + w[o + 18] + w[o + 19];
      this.armW[v] = aL + aR;
      this.legW[v] = lL + lR;
      this.headW[v] = w[o + 5];
      p.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      const s = aL + aR > 0.2 ? (aL >= aR ? 0 : 1) : lL + lR > 0.2 ? (lL >= lR ? 0 : 1) : p.x >= 0 ? 0 : 1;
      this.side[v] = s;
      this.a[v] = seg(p, pv[ARM[s][0]], pv[ARM[s][2]]);
      this.l[v] = seg(p, pv[LEG[s][0]], pv[LEG[s][2]]);
      if (w[o + 5] > 0.5) {
        top = Math.max(top, p.y);
        hc.add(p);
        hn++;
      }
    }
    this.headTop = top;
    this.head = hn ? hc.multiplyScalar(1 / hn) : pv[5].clone();
  }

  /** Welded vertices near a horizontal slice (y +- dy) passing `keep`. */
  slice(y: number, dy: number, keep: (v: number) => boolean): number[] {
    const out: number[] = [];
    for (let v = 0; v < this.nw; v++) if (Math.abs(this.pos[v * 3 + 1] - y) < dy && keep(v)) out.push(v);
    return out;
  }

  /**
   * Radial profile of a slice about (cx, cz): radius per angle bin (bins around, angle 0 = +z,
   * increasing towards +x), empty bins filled from their neighbours, lightly smoothed.
   */
  profile(vs: number[], cx: number, cz: number, bins: number, half = 0): Float32Array {
    const r = new Float32Array(bins).fill(-1);
    for (const v of vs) {
      const dx = this.pos[v * 3] - cx, dz = this.pos[v * 3 + 2] - cz;
      const b = Math.floor((((Math.atan2(dx, dz) / (Math.PI * 2)) % 1) + 1) % 1 * bins) % bins;
      r[b] = Math.max(r[b], Math.hypot(dx, dz));
    }
    if (half) {
      // Mirror left and right (the body is near symmetric; fills bins one side misses).
      for (let b = 0; b < bins; b++) {
        const m = (bins - b) % bins;
        const v = Math.max(r[b], r[m]);
        r[b] = r[m] = v;
      }
    }
    for (let pass = 0; pass < bins; pass++) {
      let any = false;
      for (let b = 0; b < bins; b++)
        if (r[b] < 0) {
          const a = r[(b + bins - 1) % bins], c = r[(b + 1) % bins];
          if (a >= 0 || c >= 0) r[b] = Math.max(a, c);
          else any = true;
        }
      if (!any) break;
    }
    for (let b = 0; b < bins; b++) if (r[b] < 0) r[b] = 0.1;
    const s = new Float32Array(bins);
    for (let b = 0; b < bins; b++) s[b] = Math.max(r[b], (r[(b + bins - 1) % bins] + 2 * r[b] + r[(b + 1) % bins]) / 4);
    return s;
  }

  /** Nearest welded vertex to a rest-pose point among those passing `keep` (brute force; small meshes). */
  nearest(x: number, y: number, z: number, keep?: (v: number) => boolean): number {
    let best = 0, bd = Infinity;
    const pos = this.pos;
    for (let v = 0; v < this.nw; v++) {
      if (keep && !keep(v)) continue;
      const d = (pos[v * 3] - x) ** 2 + (pos[v * 3 + 1] - y) ** 2 + (pos[v * 3 + 2] - z) ** 2;
      if (d < bd) {
        bd = d;
        best = v;
      }
    }
    return best;
  }
}

const cache = new WeakMap<HumanKind, Map<number, Body>>();
/** The body of one LOD of a kind, read once. */
export function bodyOf(kind: HumanKind, lod: number): Body {
  let m = cache.get(kind);
  if (!m) cache.set(kind, (m = new Map()));
  let b = m.get(lod);
  if (!b) m.set(lod, (b = new Body(kind, lod)));
  return b;
}
