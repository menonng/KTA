// Clothes as geometry (render/garment/*): a piece of clothing is cut from the body itself. Each
// body vertex gets a signed depth under the piece (metres, > 0 covered) from the piece's shape
// (play/clothes.ts: hem, sleeve, neckline, legs ...); the body's triangles where it is covered
// (plus a margin) are clipped along that line, pushed out along the smoothed normal by the
// cloth's thickness and room, smoothed so the body's folds do not show through, and skinned with
// the body's own weights, so the cloth moves exactly as the skin under it. What a body cannot give
// (a hood lying on the back, a collar, a long coat's skirt round both legs, a cap's brim, a
// slide's sole) is made here as small meshes on the bones. The covered body is hidden in its
// shader (aCov), so it can never poke through the cloth.
import * as THREE from 'three';
import { NB, sstep, type Body } from './body';
import type { Cloth } from '../../play/clothes';

/** Texture rows: torso, limbs, small parts (v). */
export const ROW = { torso: [0, 0.55], limb: [0.55, 0.9], part: [0.9, 1] } as const;

/** Depth fields of a piece over the welded body (m): where the cloth mesh lies, what it hides, bare skin. */
export interface Fields {
  shell: Float32Array | null;
  hide: Float32Array;
  bare: Float32Array | null;
}

/** Stored as normalized int8 (x 4: +-0.25 m), and the shell is cut from the same stored value. */
export const COV_SCALE = 4;
const q = (f: number) => Math.round(Math.max(-1, Math.min(1, f * COV_SCALE)) * 127) / 127 / COV_SCALE;

export interface Piece {
  pos: number[];
  nrm: number[];
  uv: number[];
  /** Sparse skin (4 bones, 4 weights). */
  bones: number[];
  wts: number[];
  /** Where each vertex lies on the body (for the cover of pieces worn over it): welded a, b, t. */
  ia: number[];
  ib: number[];
  t: number[];
  index: number[];
  /** Pieces made of rings (loft.ts): where each vertex lies, for the cover worked out exactly. */
  spots?: import('./loft').Spot[];
}

export const newPiece = (): Piece => ({ pos: [], nrm: [], uv: [], bones: [], wts: [], ia: [], ib: [], t: [], index: [] });

/** Body measures the cloth textures are drawn to (m): circumference and length of each row. */
export interface Metrics {
  torso: [number, number];
  limb: [number, number];
  part: [number, number];
}

/** The neckline height at (x, z). */
export function neckCut(b: Body, c: Cloth, x: number, z: number): number {
  const nk = c.shape.neck ?? 'crew';
  const nb = b.neckY - 0.012;
  const fz = sstep(-0.01, 0.07, z - b.neck.z);
  const drop = nk === 'v' ? 0.15 : nk === 'collar' ? 0.075 : nk === 'stand' ? -0.03 : nk === 'hood' ? 0.045 : 0.05;
  const sx = nk === 'v' ? Math.max(0, 1 - Math.abs(x - b.neck.x) / 0.11) : Math.max(0, 1 - ((x - b.neck.x) / 0.12) ** 2);
  return nb - drop * fz * sx + (nk === 'stand' ? 0.02 : 0);
}

/** The piece's depth fields over the body. */
export function fields(b: Body, c: Cloth): Fields {
  const s = c.shape, n = b.nw, P = b.pos;
  const shell = new Float32Array(n).fill(-1);
  const hide = new Float32Array(n).fill(-1);
  let bare: Float32Array | null = null;
  if (c.crowd === 'scarf') return { shell, hide, bare }; // (over everything, hides nothing: loft.ts scarf)
  if (s.hem !== undefined) {
    const hemY = b.hipY + (s.skirt !== undefined ? Math.max(s.hem, -0.06) : s.hem) * b.torsoLen;
    const skirtY = s.skirt !== undefined ? b.hipY - s.skirt * b.legLen : 0;
    for (let v = 0; v < n; v++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
      const fT = Math.min(y - hemY, neckCut(b, c, x, z) - y);
      const fA = s.sleeve ? (s.sleeve - b.a[v]) * b.armLen : (-0.03 - b.a[v]) * b.armLen;
      let f = fT + (fA - fT) * sstep(0.3, 0.7, b.armW[v]);
      if (b.headW[v] > 0.5) f = -0.1;
      if (s.front) f = Math.min(f, z - b.cz - 0.01);
      let fs = f;
      // A skirted coat: the torso part stops at the legs (the skirt mesh goes round both).
      if (s.skirt !== undefined) fs = Math.min(f, (0.55 - b.legW[v]) * 0.2);
      let fh = s.skirt !== undefined ? fs : f;
      if (s.skirt !== undefined && !s.front && b.legW[v] > 0.3 && b.armW[v] < 0.3) fh = Math.max(fh, y - skirtY);
      shell[v] = q(fs);
      // (inside a stand-up collar nothing of what is under it shows)
      if (s.neck === 'stand' && !s.front && b.armW[v] < 0.3 && b.headW[v] < 0.5 && y > b.neckY - 0.12) fh = Math.max(fh, Math.min(y - hemY, neckCut(b, c, x, z) + 0.04 - y));
      hide[v] = q(fh);
    }
  } else if (s.leg !== undefined) {
    const waistY = b.hipY + (s.waist ?? 0.16) * b.torsoLen;
    const short = s.leg < 0.7;
    if (short) bare = new Float32Array(n).fill(-1);
    for (let v = 0; v < n; v++) {
      const y = P[v * 3 + 1];
      let f = Math.min(waistY - y, (s.leg - b.l[v]) * b.legLen);
      f = f + (-0.1 - f) * sstep(0.3, 0.7, b.armW[v]);
      if (b.headW[v] > 0.5) f = -0.1;
      shell[v] = hide[v] = q(f);
      if (bare) {
        const fb = Math.min((b.l[v] - s.leg) * b.legLen, (1.03 - b.l[v]) * b.legLen);
        bare[v] = q(fb + (-0.1 - fb) * (1 - sstep(0.4, 0.7, b.legW[v])));
      }
    }
  } else if (s.shoe) {
    const from = s.shoe === 'slide' ? (s.socks ?? 0.74) : 0.93;
    for (let v = 0; v < n; v++) {
      const f0 = (b.l[v] - from) * b.legLen;
      const f = -0.1 + (f0 + 0.1) * sstep(0.3, 0.7, b.legW[v]);
      shell[v] = hide[v] = q(f);
    }
  } else if (s.hat) {
    const { fr, bk } = hatLine(b, c);
    for (let v = 0; v < n; v++) {
      const z = P[v * 3 + 2], y = P[v * 3 + 1];
      const line = b.headTop - (fr + (bk - fr) * sstep(b.head.z + 0.05, b.head.z - 0.06, z));
      const f = -0.1 + (y - line + 0.1) * sstep(0.3, 0.7, b.headW[v]);
      hide[v] = q(f);
    }
    return { shell: null, hide, bare };
  }
  return { shell, hide, bare };
}

/**
 * Bare skin of the crowd (2026-12-11), > 0 bare: the model's own trousers under shorts, down to
 * just above its shoes (leg scale `end`), and its own sleeves below a short sleeve, down to the
 * wrist. Painted in a skin tone by the body shader when the person wears that piece (humans.ts
 * aBare, gated per person by the wear mask's bits 8 and 9). Null when the piece leaves nothing bare.
 */
export function crowdBare(b: Body, c: Cloth, end = 0.92): Float32Array | null {
  const s = c.shape, n = b.nw;
  if (s.leg !== undefined && s.leg < 0.7) {
    const out = new Float32Array(n);
    for (let v = 0; v < n; v++) {
      const fb = Math.min((b.l[v] - s.leg) * b.legLen, (end - b.l[v]) * b.legLen);
      out[v] = q(fb + (-0.1 - fb) * (1 - sstep(0.4, 0.7, b.legW[v])));
    }
    return out;
  }
  if (s.hem !== undefined && s.sleeve !== undefined && s.sleeve > 0 && s.sleeve < 0.6) {
    const out = new Float32Array(n);
    for (let v = 0; v < n; v++) {
      const fb = Math.min((b.a[v] - s.sleeve) * b.armLen, (0.985 - b.a[v]) * b.armLen);
      out[v] = q(fb + (-0.1 - fb) * (1 - sstep(0.4, 0.7, b.armW[v])));
    }
    return out;
  }
  return null;
}

/** The neck's own radius (no shoulder muscle in it, whatever the mesh is like there). */
export function neckRadius(b: Body): number {
  const d: number[] = [];
  for (const v of b.slice(b.neckY + 0.02, 0.035, (v) => b.armW[v] < 0.1 && b.headW[v] < 0.7)) d.push(Math.hypot(b.pos[v * 3] - b.neck.x, b.pos[v * 3 + 2] - b.neck.z));
  d.sort((a, z) => a - z);
  return Math.min(0.074, Math.max(0.052, d[Math.floor(d.length * 0.7)] ?? 0.06));
}

/** How far under the top of the head a hat comes, front and back. */
function hatLine(_b: Body, c: Cloth) {
  return c.shape.hat === 'beanie' ? { fr: 0.115, bk: 0.15 } : { fr: 0.1, bk: 0.12 };
}

/** Top 4 of a dense weight vector into the piece. */
export function pushSkin(p: Piece, w: Float32Array | number[]) {
  const idx = [0, 0, 0, 0], val = [0, 0, 0, 0];
  for (let b = 0; b < NB; b++) {
    const x = w[b];
    if (x <= val[3]) continue;
    let k = 3;
    while (k > 0 && x > val[k - 1]) {
      val[k] = val[k - 1];
      idx[k] = idx[k - 1];
      k--;
    }
    val[k] = x;
    idx[k] = b;
  }
  const s = val[0] + val[1] + val[2] + val[3] || 1;
  p.bones.push(idx[0], idx[1], idx[2], idx[3]);
  p.wts.push(val[0] / s, val[1] / s, val[2] / s, val[3] / s);
}

type Part = 0 | 1 | 2 | 3 | 4; // torso, arm L, arm R, leg L, leg R

/**
 * The cloth mesh cut from the body. `margin`: how far past the hidden edge the cloth reaches.
 */
export function shellPiece(b: Body, c: Cloth, fl: Fields, margin = 0.012): Piece | null {
  if (!fl.shell) return null;
  const s = c.shape, n = b.nw, P = b.pos, N = b.nrm;
  const g = new Float32Array(n);
  for (let v = 0; v < n; v++) g[v] = fl.shell[v] + margin;
  // Offset positions: thickness + room (tighter at ribbed cuffs and hems), then Taubin-smoothed
  // over the involved vertices, never closer to the body than the thickness.
  const inv = new Uint8Array(n);
  for (let i = 0; i < b.tri.length; i += 3) {
    const a = b.tri[i], bb = b.tri[i + 1], cc = b.tri[i + 2];
    if (g[a] > -0.06 || g[bb] > -0.06 || g[cc] > -0.06) inv[a] = inv[bb] = inv[cc] = 1;
  }
  const off = new Float32Array(n);
  const X = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    if (!inv[v]) continue;
    let o = s.thick + s.loose;
    if (s.rib && fl.shell[v] < 0.05) o = s.thick + s.loose * (0.35 + 0.65 * sstep(0.0, 0.05, fl.shell[v]));
    if (s.shoe && N[v * 3 + 1] < -0.35) o = 0.0025;
    if (s.leg !== undefined) o *= 0.7 + 0.3 * sstep(0.95, 0.3, b.l[v]) + 0.0; // trousers a little closer at the ankle
    off[v] = o;
    for (let k = 0; k < 3; k++) X[v * 3 + k] = P[v * 3 + k] + N[v * 3 + k] * o;
  }
  const iters = Math.min(8, Math.round(s.loose / 0.004));
  const T = new Float32Array(n * 3);
  for (let it = 0; it < iters * 2; it++) {
    const lam = it % 2 ? -0.53 : 0.5;
    for (let v = 0; v < n; v++) {
      if (!inv[v]) continue;
      const nb = b.nbr[v];
      let sx = 0, sy = 0, sz = 0, k = 0;
      for (let j = 0; j < nb.length; j++) {
        const u = nb[j];
        if (!inv[u]) continue;
        sx += X[u * 3];
        sy += X[u * 3 + 1];
        sz += X[u * 3 + 2];
        k++;
      }
      if (k < 2) {
        T[v * 3] = X[v * 3];
        T[v * 3 + 1] = X[v * 3 + 1];
        T[v * 3 + 2] = X[v * 3 + 2];
        continue;
      }
      T[v * 3] = X[v * 3] + lam * (sx / k - X[v * 3]);
      T[v * 3 + 1] = X[v * 3 + 1] + lam * (sy / k - X[v * 3 + 1]);
      T[v * 3 + 2] = X[v * 3 + 2] + lam * (sz / k - X[v * 3 + 2]);
    }
    for (let v = 0; v < n; v++) {
      if (!inv[v]) continue;
      // Not inside the body: at least the thickness out along the normal.
      const dx = T[v * 3] - P[v * 3], dy = T[v * 3 + 1] - P[v * 3 + 1], dz = T[v * 3 + 2] - P[v * 3 + 2];
      const d = dx * N[v * 3] + dy * N[v * 3 + 1] + dz * N[v * 3 + 2];
      const need = Math.min(off[v], s.thick + 0.002);
      const push = d < need ? need - d : 0;
      for (let k = 0; k < 3; k++) X[v * 3 + k] = T[v * 3 + k] + N[v * 3 + k] * push;
    }
  }
  // Clip the involved triangles along g = 0.
  const p = newPiece();
  const vid = new Map<number, number>(); // shell vertex key -> local id
  const pts: { a: number; b: number; t: number }[] = [];
  const getV = (a: number, bb: number, t: number) => {
    if (t <= 1e-6 || a === bb) {
      bb = a;
      t = 0;
    } else if (t >= 1 - 1e-6) {
      a = bb;
      t = 0;
    }
    const k = a === bb ? a : a < bb ? n + a * n + bb : n + bb * n + a;
    let id = vid.get(k);
    if (id === undefined) {
      id = pts.length;
      vid.set(k, id);
      pts.push(a < bb || a === bb ? { a, b: bb, t } : { a: bb, b: a, t: 1 - t });
    }
    return id;
  };
  const tris: number[] = [];
  for (let i = 0; i < b.tri.length; i += 3) {
    const vs = [b.tri[i], b.tri[i + 1], b.tri[i + 2]];
    const gs = vs.map((v) => g[v]);
    if (gs[0] <= 0 && gs[1] <= 0 && gs[2] <= 0) continue;
    const poly: number[] = [];
    for (let k = 0; k < 3; k++) {
      const v0 = vs[k], v1 = vs[(k + 1) % 3], g0 = gs[k], g1 = gs[(k + 1) % 3];
      if (g0 > 0) poly.push(getV(v0, v0, 0));
      if ((g0 > 0) !== (g1 > 0)) poly.push(getV(v0, v1, g0 / (g0 - g1)));
    }
    for (let k = 1; k + 1 < poly.length; k++) tris.push(poly[0], poly[k], poly[k + 1]);
  }
  if (!tris.length) return null;
  // Per shell vertex: position, normal, rest point, skin.
  const m = pts.length;
  const SP = new Float32Array(m * 3), SN = new Float32Array(m * 3), SR = new Float32Array(m * 3), SW = new Float32Array(m * NB);
  const SA = new Float32Array(m), SL = new Float32Array(m), SAW = new Float32Array(m), SLW = new Float32Array(m), SS = new Float32Array(m);
  for (let i = 0; i < m; i++) {
    const { a, b: bb, t } = pts[i];
    for (let k = 0; k < 3; k++) {
      SP[i * 3 + k] = X[a * 3 + k] * (1 - t) + X[bb * 3 + k] * t;
      SN[i * 3 + k] = N[a * 3 + k] * (1 - t) + N[bb * 3 + k] * t;
      SR[i * 3 + k] = P[a * 3 + k] * (1 - t) + P[bb * 3 + k] * t;
    }
    for (let k = 0; k < NB; k++) SW[i * NB + k] = b.w[a * NB + k] * (1 - t) + b.w[bb * NB + k] * t;
    SA[i] = b.a[a] * (1 - t) + b.a[bb] * t;
    SL[i] = b.l[a] * (1 - t) + b.l[bb] * t;
    SAW[i] = b.armW[a] * (1 - t) + b.armW[bb] * t;
    SLW[i] = b.legW[a] * (1 - t) + b.legW[bb] * t;
    SS[i] = b.side[a];
  }
  // Texture coordinates per triangle part (duplicating vertices across parts and the wrap seam).
  const map = mapper(b, c);
  const out = new Map<string, number>();
  const uvOf = (i: number, part: Part) => map(part, SR[i * 3], SR[i * 3 + 1], SR[i * 3 + 2], SA[i], SL[i]);
  for (let k = 0; k < tris.length; k += 3) {
    const tv = [tris[k], tris[k + 1], tris[k + 2]];
    let aw = 0, lw = 0, sd = 0;
    for (const i of tv) {
      aw += SAW[i];
      lw += SLW[i];
      sd += SS[i];
    }
    const part: Part = aw > 1.5 ? (sd < 1.5 ? 1 : 2) : lw > 1.5 && s.hem === undefined ? (sd < 1.5 ? 3 : 4) : 0;
    const uvs = tv.map((i) => uvOf(i, part));
    // Keep a triangle on one side of the u wrap.
    const us = uvs.map((x) => x[0]);
    if (Math.max(...us) - Math.min(...us) > 0.5) for (const x of uvs) if (x[0] < 0.5) x[0] += 1;
    for (let j = 0; j < 3; j++) {
      const i = tv[j];
      const [u, vv] = uvs[j];
      const key = `${i},${part},${u >= 1 ? 1 : 0}`;
      let o = out.get(key);
      if (o === undefined) {
        o = p.pos.length / 3;
        out.set(key, o);
        p.pos.push(SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2]);
        const nl = Math.hypot(SN[i * 3], SN[i * 3 + 1], SN[i * 3 + 2]) || 1;
        p.nrm.push(SN[i * 3] / nl, SN[i * 3 + 1] / nl, SN[i * 3 + 2] / nl);
        p.uv.push(u, vv);
        pushSkin(p, SW.subarray(i * NB, i * NB + NB));
        p.ia.push(pts[i].a);
        p.ib.push(pts[i].b);
        p.t.push(pts[i].t);
      }
      p.index.push(o);
    }
  }
  return p;
}

/** Texture coordinates on a piece: the part's cylinder (u around, front at 0.5), v along it, into its row. */
function mapper(b: Body, c: Cloth) {
  const s = c.shape, pv = b.piv;
  const row = (r: readonly [number, number], v: number) => r[0] + Math.min(1, Math.max(0, v)) * (r[1] - r[0]);
  const cyl = (dx: number, dy: number, dz: number, ax: THREE.Vector3, mirror: boolean) => {
    // Around an axis: forward = +z made perpendicular to the axis.
    const fx = -ax.x * ax.z, fy = -ax.y * ax.z, fz = 1 - ax.z * ax.z;
    const fl = Math.hypot(fx, fy, fz) || 1;
    const sx = ax.y * fz - ax.z * fy, sy = ax.z * fx - ax.x * fz, sz = ax.x * fy - ax.y * fx;
    const a = Math.atan2((dx * sx + dy * sy + dz * sz) / fl * (mirror ? -1 : 1), (dx * fx + dy * fy + dz * fz) / fl);
    return 0.5 + a / (Math.PI * 2);
  };
  const axA = [pv[9].clone().sub(pv[7]).normalize(), pv[13].clone().sub(pv[11]).normalize()];
  const axL = [pv[16].clone().sub(pv[14]).normalize(), pv[19].clone().sub(pv[17]).normalize()];
  const hemY = s.hem !== undefined ? b.hipY + s.hem * b.torsoLen - (s.skirt !== undefined ? s.skirt * b.legLen : 0) : b.hipY - 0.08;
  const waistY = b.hipY + (s.waist ?? 0.16) * b.torsoLen;
  return (part: Part, x: number, y: number, z: number, a: number, l: number): [number, number] => {
    if (part === 0) {
      const u = 0.5 + Math.atan2(x, z - b.cz) / (Math.PI * 2);
      const top = s.hem !== undefined ? neckCut(b, c, x, z) : waistY;
      const lo = s.skirt !== undefined ? b.hipY - s.skirt * b.legLen : s.hem !== undefined ? hemY : b.hipY - 0.1;
      return [u, row(ROW.torso, (y - lo) / (top - lo))];
    }
    if (part <= 2) {
      const sd = part - 1, sh = pv[sd ? 11 : 7];
      const u = cyl(x - sh.x, y - sh.y, z - sh.z, axA[sd], sd === 1);
      return [u, row(ROW.limb, a / Math.max(0.08, s.sleeve ?? 1))];
    }
    const sd = part - 3, hp = pv[sd ? 17 : 14];
    const u = cyl(x - hp.x, y - hp.y, z - hp.z, axL[sd], sd === 1);
    const from = s.shoe ? (s.shoe === 'slide' ? (s.socks ?? 0.74) : 0.93) : 0;
    const to = s.shoe ? 1.12 : (s.leg ?? 1);
    return [u, row(ROW.limb, (l - from) / (to - from))];
  };
}

/** Physical size of each texture row on this body for this piece (the textures keep their weave square). */
export function metrics(b: Body, c: Cloth): Metrics {
  const s = c.shape;
  const torsoC = s.leg !== undefined ? 1.0 : 0.98 + (s.thick + s.loose) * 6.3;
  const torsoH = s.hem !== undefined ? b.torsoLen * (1 - s.hem) + (s.skirt ?? 0) * b.legLen : (s.waist ?? 0.16) * b.torsoLen + 0.12;
  const limbC = s.leg !== undefined ? 0.52 : s.shoe ? 0.3 : 0.3 + (s.thick + s.loose) * 6.3;
  const limbL = s.leg !== undefined ? s.leg * b.legLen : s.shoe ? 0.25 : Math.max(0.05, s.sleeve ?? 0) * b.armLen;
  return { torso: [torsoC, torsoH], limb: [limbC, limbL], part: [0.5, 0.1] };
}

// ------------------------------------------------------------------ parts on the bones

/** A small mesh skinned to fixed bones, from a grid of points (rows x cols, cols wrap if `ring`). */
class Grid {
  p = newPiece();
  add(pt: THREE.Vector3, n: THREE.Vector3, u: number, v: number, skin: [number, number][], anchor: number, row: readonly [number, number] = ROW.part) {
    const w = new Float32Array(NB);
    for (const [bn, x] of skin) w[bn] += x;
    this.p.pos.push(pt.x, pt.y, pt.z);
    this.p.nrm.push(n.x, n.y, n.z);
    this.p.uv.push(u, row[0] + Math.min(1, Math.max(0, v)) * (row[1] - row[0]));
    pushSkin(this.p, w);
    this.p.ia.push(anchor);
    this.p.ib.push(anchor);
    this.p.t.push(0);
    return this.p.pos.length / 3 - 1;
  }
  quads(ids: number[][], ring: boolean) {
    for (let r = 0; r + 1 < ids.length; r++) {
      const A = ids[r], B = ids[r + 1];
      const cols = ring ? A.length : A.length - 1;
      for (let k = 0; k < cols; k++) {
        const k1 = (k + 1) % A.length;
        this.p.index.push(A[k], B[k], A[k1], A[k1], B[k], B[k1]);
      }
    }
  }
}

/** Normals of a grid piece from its faces (smooth). */
export function faceNormals(p: Piece) {
  const n = new Float32Array(p.pos.length);
  const v = (i: number) => new THREE.Vector3(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]);
  for (let k = 0; k < p.index.length; k += 3) {
    const a = p.index[k], b = p.index[k + 1], c = p.index[k + 2];
    const f = v(b).sub(v(a)).cross(v(c).sub(v(a)));
    for (const i of [a, b, c]) {
      n[i * 3] += f.x;
      n[i * 3 + 1] += f.y;
      n[i * 3 + 2] += f.z;
    }
  }
  for (let i = 0; i < n.length / 3; i++) {
    const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1;
    p.nrm[i * 3] = n[i * 3] / l;
    p.nrm[i * 3 + 1] = n[i * 3 + 1] / l;
    p.nrm[i * 3 + 2] = n[i * 3 + 2] / l;
  }
}

/** The extra parts of a piece: skirt, collar, hood, strings, hat, slide soles. */
export function partPieces(b: Body, c: Cloth, loft = false): Piece[] {
  const s = c.shape, out: Piece[] = [];
  // (rings have their coat's skirt and stand-up collar already: loft.ts)
  if (s.skirt !== undefined && !(loft && !s.bell)) out.push(skirt(b, c));
  if ((s.neck === 'collar' || s.neck === 'stand') && !loft) out.push(collar(b, c));
  if (s.hood && !loft) out.push(hood(b, c));
  if (s.hat) out.push(hat(b, c));
  if (s.shoe === 'slide') for (const sd of [0, 1]) out.push(slide(b, c, sd));
  for (const p of out) faceNormals(p);
  return out;
}

const vtmp = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** A long coat's skirt: from the hips round both legs to the hem, flaring; skinned to the thighs and shins by side. */
function skirt(b: Body, c: Cloth): Piece {
  const s = c.shape, G = new Grid();
  const bell = s.bell ?? 0, top = b.hipY + (s.skirtTop ?? Math.max(s.hem ?? 0, -0.06)) * b.torsoLen + 0.04;
  const hemY = b.hipY - (s.skirt ?? 0.6) * b.legLen;
  const rows = bell > 0.2 ? 13 : 9, cols = bell > 0.2 ? 36 : 28;
  const cz = b.cz + 0.005;
  const ids: number[][] = [];
  let prev: Float32Array | null = null;
  const pad = s.thick + s.loose;
  for (let r = 0; r < rows; r++) {
    const k = r / (rows - 1);
    const y = top + (hemY - top) * k;
    const vs = b.slice(y, 0.035, (v) => b.armW[v] < 0.3 && b.headW[v] < 0.3);
    const prof = b.profile(vs, 0, cz, cols, 1);
    if (prev) for (let j = 0; j < cols; j++) prof[j] = Math.max(prof[j], prev[j]);
    prev = prof;
    const row: number[] = [];
    // The front panel only (an apron): from side to side across the front.
    const n = s.front ? cols / 2 + 1 : cols;
    // A full ring runs from the back round to the back again (cols + 1 columns), so the u seam
    // at the back gets its own texture coordinate on both sides.
    for (let j = 0; j <= n; j++) {
      if (j === n && s.front) break;
      const ang = s.front ? -Math.PI / 2 + (j / (n - 1)) * Math.PI : -Math.PI + (j / cols) * Math.PI * 2;
      const rad = prof[Math.round(((ang / (Math.PI * 2)) % 1 + 1) % 1 * cols) % cols] + pad + k * (s.front ? 0.01 : 0.05) + bell * Math.pow(k, 0.75) * (1 + (bell > 0.2 ? 0.07 * Math.sin(ang * 9 + 1) + 0.04 * Math.sin(ang * 5) : 0));
      const x = Math.sin(ang) * rad, z = cz + Math.cos(ang) * rad;
      // Skin: hips at the top, then the thigh on that side, the shin below the knee.
      const sL = sstep(-0.06, 0.06, x);
      // (a bell of cloth hangs from the waist and the legs only push it)
      const hipK = Math.max(sstep(b.hipY - 0.12, b.hipY + 0.02, y), sstep(top - 0.12, top, y), bell > 0.2 ? 1 - 0.45 * k : 0);
      const shinK = sstep(b.kneeY + 0.05, b.kneeY - 0.08, y);
      const skin: [number, number][] = [
        [0, hipK],
        [14, (1 - hipK) * sL * (1 - shinK)],
        [15, (1 - hipK) * sL * shinK],
        [17, (1 - hipK) * (1 - sL) * (1 - shinK)],
        [18, (1 - hipK) * (1 - sL) * shinK],
      ];
      const pt = vtmp.set(x, y, z);
      const anchor = b.nearest(x * 0.6, y, cz + (z - cz) * 0.6);
      const u = s.front ? 0.25 + 0.5 * (j / (n - 1)) : 0.5 + ang / (Math.PI * 2);
      // On the torso row's lower part at the torso's own scale, so quilting and checks run on down.
      row.push(G.add(pt, UP, u, ((y - hemY) / Math.max(0.05, b.neckY - b.hipY)) * 0.9, skin, anchor, ROW.torso));
    }
    ids.push(row);
  }
  G.quads(ids, false);
  return G.p;
}

/** Collar round the neckline: a shirt's turned-down collar (open at the front) or a coat's stand-up collar. */
function collar(b: Body, c: Cloth): Piece {
  const s = c.shape, G = new Grid();
  const stand = s.neck === 'stand';
  const cols = 28;
  const prof = new Float32Array(cols).fill(neckRadius(b));
  const open = stand ? 0 : 0.42; // radians each side of the front left open
  const heights = stand ? [0, 0.04, 0.075] : [0, 0.032, 0.045, 0.012];
  const reach = stand ? [0, 0.003, 0.008] : [0, 0.004, 0.02, 0.04];
  const ids: number[][] = heights.map(() => []);
  const n = stand ? cols : cols + 1;
  for (let j = 0; j < n; j++) {
    const ang = stand ? (j / cols) * Math.PI * 2 : open + (j / cols) * (Math.PI * 2 - 2 * open);
    const bin = Math.round(((ang / (Math.PI * 2)) % 1 + 1) % 1 * cols) % cols;
    const r0 = prof[bin] + s.thick + (stand ? s.loose * 0.5 : 0.004);
    const sx = Math.sin(ang), cz = Math.cos(ang);
    const yb = neckCut(b, c, b.neck.x + sx * r0, b.neck.z + cz * r0) - 0.004;
    const anchor = b.nearest(b.neck.x + sx * r0 * 0.8, yb - 0.02, b.neck.z + cz * r0 * 0.8);
    heights.forEach((h, r) => {
      const rad = r0 + reach[r];
      const pt = vtmp.set(b.neck.x + sx * rad, yb + h, b.neck.z + cz * rad);
      const up = h / 0.08;
      ids[r].push(G.add(pt, UP, 0.5 + ang / (Math.PI * 2) > 1 ? ang / (Math.PI * 2) - 0.5 : 0.5 + ang / (Math.PI * 2), r / (heights.length - 1), [[3, 1 - 0.5 * up], [4, 0.5 * up]], anchor));
    });
  }
  G.quads(ids, stand);
  return G.p;
}

/** A hood lying down on the back: a soft roll round the back of the neck and a pouch on the shoulders. */
function hood(b: Body, c: Cloth): Piece {
  const s = c.shape, G = new Grid();
  const cols = 18, rows = 7;
  const y0 = b.neckY - 0.02;
  const prof = new Float32Array(24).fill(neckRadius(b));
  // Back surface depth (min z) by height near the middle of the back.
  const backZ = (y: number, x: number) => {
    let z = 0;
    for (let v = 0; v < b.nw; v++) {
      const P = b.pos;
      if (Math.abs(P[v * 3 + 1] - y) < 0.03 && Math.abs(P[v * 3] - x) < 0.04 && b.armW[v] < 0.3) z = Math.min(z, P[v * 3 + 2]);
    }
    return z;
  };
  const ids: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const k = r / (rows - 1);
    const row: number[] = [];
    for (let j = 0; j <= cols; j++) {
      // Across: from the left side of the neck round the back to the right (angles 70..290 deg).
      const ang = (70 + (j / cols) * 220) * (Math.PI / 180);
      const bin = Math.round((ang / (Math.PI * 2)) * 24) % 24;
      const rim = prof[bin] + s.thick + s.loose + 0.022;
      // The pouch narrows and drops down the back; it bulges out in its middle.
      const narrow = 1 - 0.45 * k;
      const x = b.neck.x + Math.sin(ang) * rim * narrow * (1 + 0.6 * k);
      const y = y0 + 0.01 - k * 0.24 + Math.abs(Math.cos(ang)) * 0;
      const zr = b.neck.z + Math.cos(ang) * rim;
      // Outside the hoodie's own back (its shell stands thick + loose off the body), bulging out in the middle.
      const bz = backZ(y, x) - s.thick - s.loose - 0.014 - 0.045 * Math.sin(Math.PI * Math.min(1, k * 1.15)) * Math.max(0, -Math.cos(ang));
      const z = k < 0.15 ? zr + (bz - zr) * (k / 0.15) * 0.5 : Math.min(bz, zr);
      const anchor = b.nearest(x, y, z + 0.03);
      row.push(G.add(vtmp.set(x, y, z), UP, j / cols, k, [[3, 0.75 - 0.25 * (1 - k)], [4, 0.25 * (1 - k)], [2, 0.25]], anchor));
    }
    ids.push(row);
  }
  G.quads(ids, false);
  return G.p;
}

/** A cap (crown fitted over the head above the cap line, and a brim) or a knitted beanie with a turned-up cuff. */
function hat(b: Body, c: Cloth): Piece {
  const s = c.shape, G = new Grid();
  const { fr, bk } = hatLine(b, c);
  const line = b.headTop - (fr + bk) / 2;
  const vs: number[] = [];
  for (let v = 0; v < b.nw; v++) if (b.headW[v] > 0.4 && b.pos[v * 3 + 1] > line - 0.03) vs.push(v);
  let x0 = Infinity, x1 = -Infinity, zf = -Infinity, zb = Infinity;
  for (const v of vs) {
    x0 = Math.min(x0, b.pos[v * 3]);
    x1 = Math.max(x1, b.pos[v * 3]);
    zf = Math.max(zf, b.pos[v * 3 + 2]);
    zb = Math.min(zb, b.pos[v * 3 + 2]);
  }
  const pad = s.thick + 0.006;
  const cx = (x0 + x1) / 2, cz = (zf + zb) / 2;
  const rx = (x1 - x0) / 2 + pad, rzf = zf - cz + pad, rzb = cz - zb + pad;
  const beanie = s.hat === 'beanie';
  const lineAt = (z: number) => b.headTop - (fr + (bk - fr) * sstep(b.head.z + 0.05, b.head.z - 0.06, z));
  const cols = 24, rows = 8;
  const ids: number[][] = [];
  const anchor = b.nearest(b.head.x, b.headTop, b.head.z);
  for (let r = 0; r <= rows; r++) {
    const k = r / rows; // 0 rim .. 1 crown
    const row: number[] = [];
    for (let j = 0; j < cols; j++) {
      const ang = (j / cols) * Math.PI * 2;
      const sx = Math.sin(ang), czz = Math.cos(ang);
      const rz = czz > 0 ? rzf : rzb;
      const zEdge = cz + czz * rz;
      const yRim = lineAt(zEdge) - (beanie ? 0.01 : 0.004);
      const ry = b.headTop + pad + (beanie ? 0.025 : 0.008) - yRim;
      const e = Math.sin((k * Math.PI) / 2), h = 1 - Math.cos((k * Math.PI) / 2);
      const x = cx + sx * rx * Math.cos((k * Math.PI) / 2) * (1 + (beanie ? 0.03 : 0));
      const z = cz + czz * rz * Math.cos((k * Math.PI) / 2);
      const y = yRim + ry * e + 0 * h;
      row.push(G.add(vtmp.set(x, y, z), UP, j / cols, k * 0.7, [[5, 1]], anchor));
    }
    ids.push(row);
  }
  G.quads(ids, true);
  if (beanie) {
    // Turned-up cuff: a band a little proud of the rim.
    const band: number[][] = [[], []];
    for (let j = 0; j < cols; j++) {
      const ang = (j / cols) * Math.PI * 2;
      const sx = Math.sin(ang), czz = Math.cos(ang);
      const rz = (czz > 0 ? rzf : rzb) + 0.007;
      const yRim = lineAt(cz + czz * rz) - 0.012;
      for (let r = 0; r < 2; r++) band[r].push(G.add(vtmp.set(cx + sx * (rx + 0.007), yRim + r * 0.055, cz + czz * rz), UP, j / cols, 0.75 + r * 0.25, [[5, 1]], anchor));
    }
    G.quads(band, true);
  } else {
    // Brim: a stiff half ellipse at the front, bent down a little at the sides.
    const seg = 14, yb = lineAt(zf) + 0.004;
    const r0: number[] = [], r1: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI; // 0 = +x side .. pi = -x side
      const ex = Math.cos(a), ez = Math.sin(a);
      const inner = vtmp.set(cx + ex * rx * 0.98, yb, cz + ez * rzf * 0.98);
      r0.push(G.add(inner, UP, i / seg, 0.72, [[5, 1]], anchor));
      const ox = cx + ex * (rx + 0.004), oz = cz + rzf + ez * 0.075 - (1 - ez) * 0.02;
      r1.push(G.add(vtmp.set(ox, yb - 0.016 * ex * ex - 0.006, Math.max(oz, cz + ez * rzf)), UP, i / seg, 0.98, [[5, 1]], anchor));
    }
    G.quads([r0, r1], false);
  }
  return G.p;
}

/** A slide: sole slab under the foot and a wide strap over the instep, on the foot bone. */
function slide(b: Body, c: Cloth, sd: number): Piece {
  const s = c.shape, G = new Grid();
  const fb = sd ? 19 : 16;
  const vs: number[] = [];
  for (let v = 0; v < b.nw; v++) if (b.w[v * NB + fb] > 0.5) vs.push(v);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity;
  for (const v of vs) {
    x0 = Math.min(x0, b.pos[v * 3]);
    x1 = Math.max(x1, b.pos[v * 3]);
    z0 = Math.min(z0, b.pos[v * 3 + 2]);
    z1 = Math.max(z1, b.pos[v * 3 + 2]);
    y0 = Math.min(y0, b.pos[v * 3 + 1]);
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 + 0.008, hz = (z1 - z0) / 2 + 0.012;
  const anchor = b.nearest(cx, y0, cz);
  const skin: [number, number][] = [[fb, 1]];
  const cols = 24;
  const ring = (y: number, grow: number, v: number) => {
    const row: number[] = [];
    for (let j = 0; j < cols; j++) {
      const a = (j / cols) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      // Superellipse outline, a little narrower at the heel.
      const k = 2 / 3.2;
      const x = cx + Math.sign(sa) * Math.abs(sa) ** k * (hx + grow) * (ca < 0 ? 0.86 : 1);
      const z = cz + Math.sign(ca) * Math.abs(ca) ** k * (hz + grow);
      row.push(G.add(vtmp.set(x, y, z), UP, j / cols, v, skin, anchor));
    }
    return row;
  };
  const yb = Math.max(0.0, y0) - 0.004;
  const top = ring(yb + 0.022, 0, 0.0), mid = ring(yb + 0.012, 0.002, 0.15), bot = ring(yb, 0, 0.3);
  G.quads([top, mid, bot], true);
  // Close the top and bottom (fan from the centre).
  const ct = G.add(vtmp.set(cx, yb + 0.022, cz), UP, 0.5, 0.0, skin, anchor), cb = G.add(vtmp.set(cx, yb, cz), UP, 0.5, 0.3, skin, anchor);
  for (let j = 0; j < cols; j++) {
    const j1 = (j + 1) % cols;
    G.p.index.push(ct, top[j1], top[j], cb, bot[j], bot[j1]);
  }
  // Strap over the instep (towards the toes).
  const zs0 = cz + hz * 0.05, zs1 = cz + hz * 0.6;
  const strap: number[][] = [];
  for (const zz of [zs0, zs1]) {
    const row: number[] = [];
    let topY = yb + 0.05;
    for (const v of vs) if (Math.abs(b.pos[v * 3 + 2] - zz) < 0.02) topY = Math.max(topY, b.pos[v * 3 + 1]);
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI;
      const x = cx + Math.cos(a) * (hx + s.thick);
      const y = yb + 0.02 + Math.sin(a) * (topY - yb - 0.02 + 0.006 + s.thick);
      row.push(G.add(vtmp.set(x, y, zz), UP, i / n, zz === zs0 ? 0.45 : 0.8, skin, anchor));
    }
    strap.push(row);
  }
  G.quads(strap, false);
  return G.p;
}
