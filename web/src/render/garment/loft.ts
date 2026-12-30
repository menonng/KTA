// Clothes as sewn tubes (2026-12-25): a top, a jacket, a coat or a pair of trousers built of rings
// round the body instead of being cut from the body's own triangles (shell.ts). The rings follow
// the body's measured outline, smoothed, so a hem is a straight hem, a collar closes round the
// neck, a check runs level, and the baffles of a padded coat stand out as real rolls that show in
// its outline. Cheaper too: about a thousand triangles for a jacket. The texture layout is
// shell.ts' own (torso row: u once round with the front at 0.5, v from the hem to the neck; limb
// row: u round the limb, v from the shoulder or hip to the end).
//
// The body and the layers below are hidden where a piece covers them (shell.ts `fields`), so the
// rings only have to look right, not to clear every fold.
import * as THREE from 'three';
import type { Cloth } from '../../play/clothes';
import { NB, sstep, type Body } from './body';
import { ROW, faceNormals, neckCut, neckRadius, newPiece, pushSkin, type Metrics, type Piece } from './shell';

/** Where a ring's point lies on the body's scales, for the cover of the pieces worn over it. */
export interface Spot {
  part: 0 | 1 | 2;
  x: number;
  y: number;
  z: number;
  /** Along the arm (part 1) or the leg (part 2). */
  t: number;
}

/** Baffles (mm apart on the torso and on the limbs, as clothTex.ts draws them) and how far they swell (m). */
const PUFF: Partial<Record<Cloth['fabric'], [number, number, number]>> = { down: [105, 75, 0.01], quilt: [70, 70, 0.004] };
const TORSO = 26, LIMB = 12;

interface Ring {
  pts: THREE.Vector3[];
  v: number;
  skin: (p: THREE.Vector3) => Float32Array;
  spot: (p: THREE.Vector3) => Spot;
  /** Moves with another ring (the inside of a hem with its outside). */
  as?: number;
}

/** Rings (first to last, each closed with its first point again) into a piece. */
function weave(rings: Ring[], us: number[], row: readonly [number, number], centre: (k: number) => THREE.Vector3, anchor: (p: THREE.Vector3) => number, body: number, even = 0, closed = true): Piece {
  const p = newPiece();
  p.spots = [];
  const n = us.length;
  // Skin, evened out round each ring and along the piece: cloth hangs over what the body does in folds.
  let W = rings.map((r) => r.pts.map((q) => r.skin(q)).map((w) => {
    const t = w.reduce((a, x) => a + x, 0) || 1;
    return w.map((x) => x / t);
  }));
  for (let k = 0; k < even; k++)
    W = W.map((R, r) => R.map((w, j) => {
      const l = R[j ? j - 1 : closed ? n - 2 : 0], g = R[j < n - 1 ? j + 1 : closed ? 1 : j], u = W[Math.max(0, r - 1)][j], d = W[Math.min(W.length - 1, r + 1)][j];
      return w.map((x, q) => x * 0.4 + 0.15 * (l[q] + g[q] + u[q] + d[q]));
    }));
  rings.forEach((r, k) => r.as !== undefined && (W[k] = W[r.as]));
  rings.forEach((r, k) =>
    r.pts.forEach((q, j) => {
      p.pos.push(q.x, q.y, q.z);
      p.nrm.push(0, 1, 0);
      p.uv.push(us[j], row[0] + Math.min(1, Math.max(0, r.v)) * (row[1] - row[0]));
      pushSkin(p, W[k][j]);
      const a = anchor(q);
      p.ia.push(a);
      p.ib.push(a);
      p.t.push(0);
      p.spots!.push(r.spot(q));
    }));
  for (let r = 0; r + 1 < rings.length; r++)
    for (let j = 0; j + 1 < n; j++) {
      const a = r * n + j, b = a + n;
      p.index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  // Facing outward (judged on the middle one of the rings that lie on the body).
  const k = body, j = n >> 2, a = k * n + j, v = (i: number) => new THREE.Vector3(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]);
  const f = v(a + n).sub(v(a)).cross(v(a + 1).sub(v(a)));
  if (f.dot(v(a).sub(centre(k))) < 0) for (let i = 0; i < p.index.length; i += 3) [p.index[i + 1], p.index[i + 2]] = [p.index[i + 2], p.index[i + 1]];
  faceNormals(p);
  // (one normal on both sides of the seam)
  if (closed) for (let r = 0; r < rings.length; r++) {
    const a = r * n, b = a + n - 1;
    for (let c = 0; c < 3; c++) p.nrm[a * 3 + c] = p.nrm[b * 3 + c] = (p.nrm[a * 3 + c] + p.nrm[b * 3 + c]) / 2;
  }
  return p;
}

const round = (r: Float32Array, times: number) => {
  let a = r;
  const n = r.length;
  for (let k = 0; k < times; k++) {
    const o = new Float32Array(n);
    for (let i = 0; i < n; i++) o[i] = (a[(i + n - 1) % n] + 2 * a[i] + a[(i + 1) % n]) / 4;
    a = o;
  }
  return a;
};

/**
 * The body's outline in the plane through `o` across `ax`: the farthest cut of the triangles whose
 * corners all pass `keep`, at `bins` angles from -PI on (0 = `f`, towards `sv`). Mirrored when
 * `half` (the bodies are all but symmetric). Gaps are bridged; null when nothing is cut.
 */
function outline(b: { pos: ArrayLike<number>; tri: ArrayLike<number> }, o: THREE.Vector3, ax: THREE.Vector3, f: THREE.Vector3, sv: THREE.Vector3, bins: number, keep: (v: number) => boolean, half = false): Float32Array | null {
  const r = new Float32Array(bins).fill(-1), P = b.pos, h = [0, 0, 0], cut: [number, number][] = [];
  const rel = (v: number, d: THREE.Vector3) => (P[v * 3] - o.x) * d.x + (P[v * 3 + 1] - o.y) * d.y + (P[v * 3 + 2] - o.z) * d.z;
  const da = (Math.PI * 2) / bins;
  for (let i = 0; i < b.tri.length; i += 3) {
    const t = [b.tri[i], b.tri[i + 1], b.tri[i + 2]];
    for (let k = 0; k < 3; k++) h[k] = rel(t[k], ax);
    if ((h[0] > 0 && h[1] > 0 && h[2] > 0) || (h[0] <= 0 && h[1] <= 0 && h[2] <= 0) || !t.every(keep)) continue;
    cut.length = 0;
    for (let k = 0; k < 3; k++) {
      const q = (k + 1) % 3;
      if (h[k] > 0 === h[q] > 0) continue;
      const e = h[k] / (h[k] - h[q]);
      cut.push([rel(t[k], sv) * (1 - e) + rel(t[q], sv) * e, rel(t[k], f) * (1 - e) + rel(t[q], f) * e]);
    }
    const [p, q] = cut, a0 = Math.atan2(p[0], p[1]);
    let d = Math.atan2(q[0], q[1]) - a0;
    d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
    const lo = Math.min(a0, a0 + d), hi = Math.max(a0, a0 + d);
    for (let k = Math.ceil((lo + Math.PI) / da); k <= (hi + Math.PI) / da; k++) {
      const a = -Math.PI + k * da, sn = Math.sin(a), cs = Math.cos(a);
      const ex = q[0] - p[0], ez = q[1] - p[1], den = sn * ez - cs * ex;
      if (Math.abs(den) < 1e-9) continue;
      const j = ((k % bins) + bins) % bins;
      r[j] = Math.max(r[j], (p[0] * ez - p[1] * ex) / den);
    }
  }
  if (half) for (let k = 0; k < bins; k++) r[k] = r[(bins - k) % bins] = Math.max(r[k], r[(bins - k) % bins]);
  if (!r.some((x) => x > 0)) return null;
  const known = r.map((x) => (x > 0 ? 1 : 0));
  for (let k = 0; k < bins; k++) {
    if (known[k]) continue;
    let l = 1, g = 1;
    while (!known[(k - l + bins * 2) % bins]) l++;
    while (!known[(k + g) % bins]) g++;
    r[k] = (r[(k - l + bins * 2) % bins] * g + r[(k + g) % bins] * l) / (l + g);
  }
  return r;
}
/** Height of the trunk's surface over (x, z), shoulders and neck muscle, without arms and head. */
function topAt(b: Body, x: number, z: number): number {
  let y = -Infinity;
  const P = b.pos;
  for (let i = 0; i < b.tri.length; i += 3) {
    const t = [b.tri[i], b.tri[i + 1], b.tri[i + 2]];
    if (t.some((v) => b.headW[v] > 0.4 || b.armW[v] > 0.7 || P[v * 3 + 1] < b.neckY - 0.2)) continue;
    const [ax, az, bx, bz, cx, cz] = t.flatMap((v) => [P[v * 3] - x, P[v * 3 + 2] - z]);
    const w0 = bx * cz - cx * bz, w1 = cx * az - ax * cz, w2 = ax * bz - bx * az, w = w0 + w1 + w2;
    if (Math.abs(w) < 1e-9 || w0 / w < 0 || w1 / w < 0 || w2 / w < 0) continue;
    y = Math.max(y, (w0 * P[t[0] * 3 + 1] + w1 * P[t[1] * 3 + 1] + w2 * P[t[2] * 3 + 1]) / w);
  }
  return y;
}
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/** Skin of a point: the weights of the body round it (Gaussian, `s` m), among those passing `keep`. */
function skinRound(b: Body, s: number, keep: (v: number) => boolean) {
  const vs: number[] = [];
  for (let v = 0; v < b.nw; v++) if (keep(v)) vs.push(v);
  return (p: THREE.Vector3) => {
    const w = new Float32Array(NB);
    let near = Infinity;
    const d2 = vs.map((v) => {
      const d = (b.pos[v * 3] - p.x) ** 2 + (b.pos[v * 3 + 1] - p.y) ** 2 + (b.pos[v * 3 + 2] - p.z) ** 2;
      near = Math.min(near, d);
      return d;
    });
    vs.forEach((v, i) => {
      const e = (d2[i] - near) / (2 * s * s);
      if (e > 6) return;
      const k = Math.exp(-e);
      for (let q = 0; q < NB; q++) w[q] += k * b.w[v * NB + q];
    });
    return w;
  };
}

/** The torso of a top or a coat, its skirt with it, up to the neck (and a stand-up collar). */
function torso(b: Body, c: Cloth, m: Metrics): Piece {
  const s = c.shape, pad = s.thick + s.loose * 0.8, cz = b.cz, cx = b.neck.x;
  const puff = PUFF[c.fabric];
  const long = s.skirt !== undefined && !s.bell;
  const lo = (long ? b.hipY - s.skirt! * b.legLen : b.hipY + s.hem! * b.torsoLen) - 0.015;
  const sh = [b.piv[7], b.piv[11]];
  const yS = (sh[0].y + sh[1].y) / 2 + 0.035 + s.thick;
  const top = b.neckY - 0.012;
  const angs = Array.from({ length: TORSO + 1 }, (_, j) => -Math.PI + (j / TORSO) * Math.PI * 2);
  // Levels, on the baffles' seams and crowns where it has any.
  const step = puff ? puff[0] / 3000 / m.torso[1] : 0.058 / (top - lo);
  const vS = (yS - lo) / (top - lo), levels: number[] = [];
  for (let v = 0; v < vS - step * 0.6; v += step) levels.push(v);
  levels.push(vS);
  const keep = (v: number) => b.armW[v] < 0.35 && b.headW[v] < 0.3;
  const armpit = Math.min(sh[0].y, sh[1].y) - 0.09;
  // Outline at each level, from the top down: a loose piece hangs from the chest instead of
  // following the waist, a coat opens a little towards its hem.
  const out: Float32Array[] = [];
  let hang: Float32Array | null = null;
  for (let i = levels.length - 1; i >= 0; i--) {
    const y = lo + levels[i] * (top - lo);
    const r = round(outline(b, new THREE.Vector3(cx, Math.min(y, sh[0].y - 0.02), cz), Y, Z, X, TORSO, keep, true) ?? hang ?? new Float32Array(TORSO).fill(0.12), 2);
    if (y > armpit) {
      // (across the shoulders: out to the joints, where the sleeves begin)
      const k = sstep(armpit, yS - 0.02, y);
      for (let j = 0; j < TORSO; j++) {
        // (the chest slopes back to the collar bones, the back a little less)
        r[j] *= 1 - (Math.cos(angs[j]) > 0 ? 0.13 : 0.08) * k ** 1.5 * Math.cos(angs[j]) ** 2;
        const sn = Math.abs(Math.sin(angs[j])), w = (Math.abs(sh[0].x - sh[1].x) / 2 - 0.036) * k;
        r[j] = Math.max(Math.min(r[j], (Math.abs(sh[0].x - sh[1].x) / 2 - 0.02) / Math.max(0.2, sn)), w * sn ** 6);
      }
    } else {
      if (hang) for (let j = 0; j < TORSO; j++) r[j] = Math.max(r[j], hang[j] * (1 - (0.12 - Math.min(0.1, s.loose * 3)) * 0.35));
      hang = Float32Array.from(r);
    }
    out[i] = r;
  }
  const near = skinRound(b, 0.045, (v) => b.headW[v] < 0.5 && b.armW[v] < 0.35);
  const skin = (p: THREE.Vector3) => {
    if (p.y > b.hipY + 0.03 || !long) {
      const w = near(p);
      // (a hem under the hips is carried by them more than by either thigh)
      const k = 0.55 * sstep(b.hipY + 0.05, b.hipY - 0.06, p.y);
      let sum = 0;
      for (let q = 0; q < NB; q++) sum += w[q];
      for (let q = 0; q < NB; q++) w[q] *= (1 - k) / (sum || 1);
      w[0] += k;
      return w;
    }
    const w = new Float32Array(NB), l = sstep(-0.09, 0.09, p.x);
    const hip = Math.max(0.3, sstep(b.hipY - 0.16, b.hipY + 0.03, p.y)), shin = sstep(b.kneeY + 0.05, b.kneeY - 0.1, p.y);
    w[0] = hip;
    w[14] = (1 - hip) * l * (1 - shin);
    w[15] = (1 - hip) * l * shin;
    w[17] = (1 - hip) * (1 - l) * (1 - shin);
    w[18] = (1 - hip) * (1 - l) * shin;
    return w;
  };
  const spot = (p: THREE.Vector3): Spot => ({ part: 0, x: p.x, y: p.y, z: p.z, t: 0 });
  const rings: Ring[] = [];
  const ring = (v: number, f: (j: number, a: number) => [r: number, y: number], c0 = [cx, cz]) => {
    const pts = angs.map((a, j) => {
      const [r, y] = f(j % TORSO, a);
      return new THREE.Vector3(c0[0] + Math.sin(a) * r, y, c0[1] + Math.cos(a) * r);
    });
    rings.push({ pts, v, skin, spot });
  };
  const swell = (v: number) => (puff && v > 0 ? puff[2] * (2 * Math.abs(Math.sin((Math.PI * v * m.torso[1] * 1000) / puff[0])) - 1) : 0);
  const radius = (i: number, j: number) => {
    const y = lo + levels[i] * (top - lo), below = Math.max(0, b.hipY - y) / Math.max(0.1, b.legLen);
    const tight = s.rib && levels[i] < 0.06 ? 0.35 : 1;
    // (gathered folds of a heavy coat towards its hem)
    const fold = long && !puff ? 0.008 * below * Math.sin(angs[j] * 7 + 0.6) : 0;
    return out[i][j] + s.thick + (pad - s.thick) * tight + swell(levels[i]) + (long ? 0.09 * below : 0) + fold + (s.rib ? 0.01 : 0.018) * sstep(b.hipY + 0.2, b.hipY + 0.05, y);
  };
  // Inside of the hem, then up the outside.
  ring(0, (j) => [radius(0, j) - s.thick * 0.7 - 0.012, lo + 0.03]);
  ring(0, (j) => [radius(0, j) - s.thick * 0.5 - 0.004, lo]);
  levels.forEach((v, i) => ring(v, (j) => [radius(i, j), lo + v * (top - lo) + (i ? 0 : 0.006)]));
  const body = rings.length - 3;
  // Over the shoulders to the neck.
  const last = levels.length - 1, N = [b.neck.x, b.neck.z];
  const nr = neckRadius(b), stand = s.neck === 'stand';
  const rn = nr + s.thick * (stand ? 1 : 0.6) + 0.004;
  const yn = (a: number) => neckCut(b, c, N[0] + Math.sin(a) * rn, N[1] + Math.cos(a) * rn) + s.thick * 0.4;
  // (over the body's own shoulders and neck muscle wherever they are, smoothed round)
  let neckY: Float32Array = new Float32Array(TORSO);
  for (const t of [0.12, 0.27, 0.48, 0.7, 0.88, 1]) {
    const q = angs.slice(0, TORSO).map((a, j) => {
      const r0 = radius(last, j);
      // (seen as points: the neck stands a little before or behind the chest's middle)
      const x0 = cx + Math.sin(a) * r0, z0 = cz + Math.cos(a) * r0, x1 = N[0] + Math.sin(a) * rn, z1 = N[1] + Math.cos(a) * rn;
      // Down from the neck along the muscle, then level out to the shoulder.
      const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = yS + (yn(a) - yS) * t ** (0.8 + 0.7 * Math.abs(Math.sin(a)));
      return [x, z, Math.max(y + 0.01 * Math.sin(Math.PI * t), Math.min(topAt(b, x, z), b.neckY + 0.035) + s.thick * 0.8 + 0.004)];
    });
    const ys = round(Float32Array.from(q, (e) => e[2]), 2);
    if (t === 1) neckY = ys;
    rings.push({ pts: angs.map((_, j) => new THREE.Vector3(q[j % TORSO][0], ys[j % TORSO], q[j % TORSO][1])), v: levels[last] + (1 - levels[last]) * t, skin, spot });
  }
  const edge = rings.length - 1;
  const nring = (v: number, dr: (a: number) => number, dy: (a: number) => number) => {
    ring(v, (j, a) => [rn + dr(a), neckY[j] + dy(a)], N);
    rings[rings.length - 1].as = edge;
  };
  const flat = (x: number) => () => x;
  if (stand) {
    const h = puff ? 0.05 : 0.045, w = puff ? 0.014 : 0.004;
    nring(0.99, flat(w + 0.004), flat(h * 0.45));
    nring(0.99, flat(w * 0.6), flat(h));
    nring(0.99, flat(-s.thick * 0.5), flat(h + 0.003));
    nring(0.99, flat(-s.thick * 0.8), flat(0));
  } else if (s.neck === 'collar') {
    // Turned down: up the neck, over, and out onto the shoulders; its points part at the throat.
    const k = (a: number) => sstep(0.08, 0.42, Math.abs(a)), big = long ? 1.7 : 1;
    nring(0.99, flat(-0.003), (a) => 0.026 * k(a));
    nring(0.99, (a) => 0.004 * k(a), (a) => 0.034 * k(a) + 0.002);
    nring(0.99, (a) => 0.012 * k(a) * big, (a) => 0.026 * k(a) + 0.003);
    nring(0.99, (a) => (0.03 + 0.012 * sstep(0.9, 0.3, Math.abs(a))) * k(a) * big, (a) => (-0.004 - 0.03 * sstep(0.9, 0.3, Math.abs(a))) * k(a) * big + 0.008);
  } else if (s.neck === 'hood') {
    // The hood's own edge round the neck, open at the throat (the rest lies on the back: shell.ts hood).
    const k = (a: number) => 0.25 + 0.75 * sstep(0.2, 1.3, Math.abs(a));
    nring(0.99, (a) => 0.012 * k(a), (a) => 0.022 * k(a));
    nring(0.99, (a) => 0.01 * k(a), (a) => 0.045 * k(a));
    nring(0.99, (a) => -0.006 * k(a), (a) => 0.046 * k(a));
    nring(0.99, flat(-0.008), flat(-0.01));
  } else nring(1, flat(-0.006), flat(-0.004)), nring(1, flat(-0.009), flat(-0.03));
  rings[0].as = rings[1].as = 2;
  const us = angs.map((a) => 0.5 + a / (Math.PI * 2));
  // Round by length, not by angle, so that a weave stays square on a flat chest; front and back stay put.
  const mid = rings[Math.max(2, Math.round(rings.length * 0.45))].pts;
  for (const [i0, i1] of [[0, TORSO / 2], [TORSO / 2, TORSO]]) {
    const len = [0];
    for (let j = i0; j < i1; j++) len.push(len[len.length - 1] + mid[j].distanceTo(mid[j + 1]));
    for (let j = i0; j <= i1; j++) us[j] = (i0 ? 0.5 : 0) + 0.5 * (len[j - i0] / len[len.length - 1]);
  }
  const mids = rings.map((r) => r.pts.slice(1).reduce((a, q) => a.add(q), new THREE.Vector3()).multiplyScalar(1 / TORSO));
  return weave(rings, us, ROW.torso, (k) => mids[k], (p) => b.nearest(p.x, p.y, p.z), body, 3);
}

/** A sleeve or a trouser leg: rings along the bones, `from` to `to` on the limb's own scale. */
function tube(b: Body, c: Cloth, m: Metrics, arm: boolean, sd: number, from: number, to: number): Piece {
  const s = c.shape, puff = PUFF[c.fabric];
  const B = arm ? (sd ? [11, 12, 13] : [7, 8, 9]) : sd ? [17, 18, 19] : [14, 15, 16];
  const [p0, p1, p2] = B.map((i) => b.piv[i]);
  const L0 = p0.distanceTo(p1), L = L0 + p1.distanceTo(p2), mid = L0 / L;
  const W = arm ? b.armW : b.legW;
  const on = (v: number) => W[v] > (arm ? 0.6 : 0.4) && b.side[v] === sd;
  const at = (t: number) => (t <= mid ? p0.clone().lerp(p1, t / mid) : p1.clone().lerp(p2, (t - mid) / (1 - mid)));
  const step = puff ? puff[1] / 3000 / m.limb[1] : arm ? 0.12 : 0.085;
  const ts: number[] = [];
  if (from < 0) ts.push(from, from * 0.65, from * 0.3);
  for (let v = 0; v < 1 - step * 0.4; v += step) ts.push(Math.max(0, from) + v * (to - Math.max(0, from)));
  ts.push(to);
  const us = Array.from({ length: LIMB + 1 }, (_, j) => j / LIMB);
  const frame = (t: number) => {
    // (the bend eased over the joint)
    const ax = at(t + 0.09).sub(at(t - 0.09)).normalize();
    const f = new THREE.Vector3(0, 0, 1).addScaledVector(ax, -ax.z).normalize();
    return { o: at(t), f, s: new THREE.Vector3().crossVectors(ax, f).multiplyScalar(sd ? -1 : 1) };
  };
  // The limb's outline at each ring, smoothed round and along.
  const prof = ts.map((t) => {
    const q = Math.max(arm ? 0.2 : 0.02, Math.min(0.96, t)), { o, f, s: sv } = frame(q);
    const r = outline(b, o, new THREE.Vector3().crossVectors(sv, f), f, sv, LIMB, on) ?? new Float32Array(LIMB).fill(arm ? 0.045 : 0.07);
    const med = Array.from(r).sort((a, z) => a - z)[LIMB >> 1];
    for (let k = 0; k < LIMB; k++) r[k] = Math.min(r[k], med * 1.35);
    return round(r, arm ? 4 : 2);
  });
  for (let k = 0; k < 2; k++)
    for (let i = 1; i + 1 < prof.length; i++) for (let j = 0; j < LIMB; j++) prof[i][j] = (prof[i - 1][j] + 2 * prof[i][j] + prof[i + 1][j]) / 4;
  if (!arm) {
    // Trousers fall from the thigh and the knee: they do not follow the calf in.
    for (let i = 1; i < prof.length; i++) for (let j = 0; j < LIMB; j++) prof[i][j] = Math.max(prof[i][j], prof[i - 1][j] * (ts[i] < 0.5 ? 0.93 : 0.955) - 0.0005);
  }
  const span = to - Math.max(0, from);
  const vOf = (t: number) => (t - Math.max(0, from)) / span;
  const rad = (i: number, j: number) => {
    const v = vOf(ts[i]);
    const end = s.rib && v > 0.93 ? 0.25 : 1;
    const sw = puff && v > 0 ? puff[2] * 0.75 * (2 * Math.abs(Math.sin((Math.PI * v * m.limb[1] * 1000) / puff[1])) - 1) : 0;
    // (creases gather at the elbow and over the shoe)
    const crease = puff ? 0 : arm ? 0.003 * Math.sin(ts[i] * 38 + j * 1.3) : 0.004 * Math.sin(ts[i] * 30 + j) * sstep(0.7, 1, ts[i]);
    return prof[i][j % LIMB] * (ts[i] < 0 ? [0.36, 0.66, 0.86][i] : 1) + (s.thick + s.loose * 0.75 * end) * (ts[i] < 0 ? [0.4, 0.85, 1][i] : 1) + sw + (arm ? 0 : 0.008 * sstep(0.8, 1, ts[i])) + crease * Math.min(1, s.loose / 0.012);
  };
  const skin = (t: number) => {
    const w = new Float32Array(NB), low = sstep(mid - 0.09, mid + 0.09, t);
    if (arm) {
      const up = sstep(-0.16, 0.05, t);
      w[3] = (1 - up) * 0.4;
      w[B[0] - 1] = (1 - up) * 0.6;
      w[B[0]] = up * (1 - low);
      w[B[1]] = up * low;
    } else {
      const up = 0.35 + 0.65 * sstep(-0.05, 0.14, t);
      w[0] = 1 - up;
      w[B[0]] = up * (1 - low);
      w[B[1]] = up * low;
    }
    return () => w;
  };
  const rings: Ring[] = [];
  const ring = (i: number, dr: number, dt: number) => {
    const t = ts[i] + dt, { o, f, s: sv } = frame(t);
    rings.push({
      pts: us.map((u, j) => {
        const a = (u - 0.5) * Math.PI * 2, r = rad(i, j) + dr;
        const q = o.clone().addScaledVector(f, Math.cos(a) * r).addScaledVector(sv, Math.sin(a) * r);
        // (the sleeve head runs on from the shoulder's slope, no puff over it)
        if (arm && t < 0.25) {
          const lid = p0.y + 0.034 + s.thick * 0.8 + s.loose * 0.3 - Math.max(0, Math.abs(q.x) - Math.abs(p0.x)) * 0.5;
          if (q.y > lid) q.y = lid + (q.y - lid) * (0.25 + 0.75 * sstep(0.1, 0.25, t));
        }
        return q;
      }),
      v: vOf(ts[i]), skin: skin(t), spot: (p) => ({ part: arm ? 1 : 2, x: p.x, y: p.y, z: p.z, t }),
    });
  };
  ts.forEach((_, i) => ring(i, 0, 0));
  ring(ts.length - 1, -s.thick * 0.6 - 0.004, 0.004);
  ring(ts.length - 1, -s.thick * 0.9 - 0.01, -0.06);
  const keep = (v: number) => W[v] > 0.3 && b.side[v] === sd;
  return weave(rings, us, ROW.limb, (k) => frame(ts[Math.min(k, ts.length - 1)]).o, (p) => b.nearest(p.x, p.y, p.z, keep), Math.min(5, ts.length - 2));
}

/** The seat of a pair of trousers, from the waist to where the legs part. */
function seat(b: Body, c: Cloth, legs: Piece[]): Piece {
  const s = c.shape, waist = b.hipY + (s.waist ?? 0.16) * b.torsoLen, lo = b.hipY - 0.1;
  let fork = -Infinity;
  for (let v = 0; v < b.nw; v++) if (Math.abs(b.pos[v * 3]) < 0.02 && b.pos[v * 3 + 1] < b.hipY + 0.02) fork = Math.max(fork, -b.pos[v * 3 + 1]);
  const low = Math.max(b.hipY - 0.13, Math.min(b.hipY - 0.05, -fork)) - 0.012;
  const angs = Array.from({ length: TORSO + 1 }, (_, j) => -Math.PI + (j / TORSO) * Math.PI * 2);
  const keep = (v: number) => b.armW[v] < 0.2;
  // Its lower edge lies on the legs, so that there is no step where they come out of it.
  const under = (y: number) => legs.map((l) => outline({ pos: l.pos, tri: l.index }, new THREE.Vector3(0, y, b.cz), Y, Z, X, TORSO, () => true));
  const near = skinRound(b, 0.04, keep), n = 7;
  const rings: Ring[] = [];
  for (let i = 0; i <= n; i++) {
    const y = low + ((waist + 0.015 - low) * i) / n, r = round(outline(b, new THREE.Vector3(0, y, b.cz), Y, Z, X, TORSO, keep, true) ?? new Float32Array(TORSO).fill(0.15), 1), on = y < low + 0.14 ? under(y).filter((o) => o !== null) : [];
    rings.push({
      pts: angs.map((a, j) => {
        const own = r[j % TORSO] + s.thick + s.loose * 0.75 * Math.max(0, 1 - 1.5 * (i / n)), k = sstep(low + 0.14, low + 0.02, y);
        const q = on.length ? own + (Math.max(...on.map((o) => o[j % TORSO])) + (i ? 0.004 : -0.012) - own) * k : own;
        return new THREE.Vector3(Math.sin(a) * q, y, b.cz + Math.cos(a) * q);
      }),
      v: (y - lo) / (waist - lo), skin: near, spot: (p) => ({ part: 0, x: p.x, y: p.y, z: p.z, t: 0 }),
    });
  }
  return weave(rings, angs.map((a) => 0.5 + a / (Math.PI * 2)), ROW.torso, (k) => new THREE.Vector3(0, rings[k].pts[0].y, b.cz), (p) => b.nearest(p.x, p.y, p.z), 2, 2);
}

/** A hood lying on the back of `on` (the hoodie's torso): a soft pouch, its edges sunk into the back. */
function hood(b: Body, on: Piece): Piece {
  const top = b.neckY + 0.012, drop = 0.23, half = 0.135, cols = 12, rows = 8;
  const near = skinRound(b, 0.05, (v) => b.armW[v] < 0.3 && b.headW[v] < 0.3);
  const rings: Ring[] = [], us = Array.from({ length: cols + 1 }, (_, j) => j / cols);
  for (let i = 0; i <= rows; i++) {
    const k = i / rows, y = top - drop * k, wide = half * (0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, k * 1.5 + 0.1))) * Math.sqrt(Math.max(0.05, 1 - k ** 5));
    const r = outline({ pos: on.pos, tri: on.index }, new THREE.Vector3(b.neck.x, y, b.cz), Y, Z, X, 48, () => true);
    rings.push({
      pts: us.map((u) => {
        const e = u * 2 - 1, x = b.neck.x + e * wide, bulge = (1 - e * e) * Math.sin(Math.PI * Math.min(1, 0.22 + k * 0.78)) ** 0.7;
        // (the back's own surface under this point)
        let z = b.neck.z - 0.07;
        if (r) for (let j = 0; j < 48; j++) {
          const a = -Math.PI + (j / 48) * Math.PI * 2;
          if (Math.cos(a) < 0 && Math.abs(Math.sin(a) * r[j] - e * wide) < 0.022) z = Math.min(z, b.cz + Math.cos(a) * r[j]);
        }
        return new THREE.Vector3(x, y + 0.018 * e * e, z + 0.012 - 0.066 * bulge);
      }),
      v: 0.2 + 0.7 * k, skin: near, spot: (p) => ({ part: 0, x: p.x, y: p.y, z: p.z, t: 0 }),
    });
  }
  for (let k = 0; k < 2; k++) for (const r of rings) r.pts.forEach((q, j, A) => j && j < cols && (q.z = (A[j - 1].z + 2 * q.z + A[j + 1].z) / 4));
  return weave(rings, us, ROW.torso, () => new THREE.Vector3(b.neck.x, b.neckY - 0.1, b.cz), (p) => b.nearest(p.x, p.y, p.z), 3, 1, false);
}

/** A scarf: twice round the neck, loosely, and an end down the chest. */
function scarf(b: Body): Piece[] {
  const nr = neckRadius(b), N = b.neck, US = Array.from({ length: 9 }, (_, j) => j / 8), out: Piece[] = [];
  const near = skinRound(b, 0.05, (v) => b.armW[v] < 0.3 && b.headW[v] < 0.6);
  const spot = (p: THREE.Vector3): Spot => ({ part: 0, x: p.x, y: p.y, z: p.z, t: 0 });
  const roll = (path: (k: number) => THREE.Vector3, side: (k: number) => THREE.Vector3, w: (k: number) => number, h: (k: number) => number, n: number, skin: Ring['skin']) => {
    const mids = Array.from({ length: n + 1 }, (_, k) => path(k / n));
    out.push(weave(mids.map((o, i) => {
      const t = i / n, d = mids[Math.min(n, i + 1)].clone().sub(mids[Math.max(0, i - 1)]).normalize(), sv = side(t).addScaledVector(d, -side(t).dot(d)).normalize(), up = new THREE.Vector3().crossVectors(d, sv);
      return { pts: US.map((u) => o.clone().addScaledVector(sv, Math.cos(u * 2 * Math.PI) * w(t)).addScaledVector(up, Math.sin(u * 2 * Math.PI) * h(t))), v: (t * n * 0.09) % 1, skin, spot };
    }), US, ROW.torso, (k) => mids[k], (p) => b.nearest(p.x, p.y, p.z), n >> 1, 1));
  };
  const round = (k: number) => k * Math.PI * 4 + 0.5;
  // (looser and lower in front; the second turn lies on the first)
  roll((k) => {
    const a = round(k), f = 0.5 + 0.5 * Math.cos(a), r = nr + 0.034 + 0.018 * f + (k < 0.5 ? 0.012 : 0) + 0.003 * Math.sin(a * 5);
    return new THREE.Vector3(N.x + Math.sin(a) * r, b.neckY + 0.012 + 0.028 * (k - 0.5) * 2 - 0.022 * f + 0.004 * Math.sin(a * 3), N.z + 0.004 + Math.cos(a) * r);
  }, (k) => new THREE.Vector3(Math.sin(round(k)), 0.2, Math.cos(round(k))), (k) => 0.021 + 0.003 * Math.sin(k * 40), () => 0.031, 40, near);
  const top = b.neckY - 0.012, long = 0.33;
  const zAt = (y: number) => {
    const r = outline(b, new THREE.Vector3(N.x, y, b.cz), Y, Z, X, TORSO, (v) => b.armW[v] < 0.3 && b.headW[v] < 0.3, true);
    return b.cz + (r ? r[(TORSO >> 1) + 1] : 0.12);
  };
  const front = N.z + nr + 0.045;
  let z0 = front;
  const zs = Array.from({ length: 8 }, (_, i) => (z0 = Math.max(z0 - 0.022, zAt(top - (long * i) / 7) + 0.056)));
  roll((k) => new THREE.Vector3(N.x + 0.045 + 0.02 * k, top + 0.02 - long * k, zs[Math.round(k * 7)] - (k < 0.1 ? 0.024 : 0)), () => new THREE.Vector3(1, 0, 0), (k) => 0.036 + 0.018 * k, (k) => 0.014 - 0.006 * k, 7, near);
  return out;
}

/** Whether a piece is made of rings (an apron, shoes, hats and scarves are not). */
export const lofted = (c: Cloth) => !c.shape.front && (c.shape.hem !== undefined || c.shape.leg !== undefined);

/** The piece in rings. `m`: the measures its texture was drawn to. */
export function loftPieces(b: Body, c: Cloth, m: Metrics): Piece[] {
  // (down stands well off the body, but nobody is a barrel)
  if (PUFF[c.fabric]) c = { ...c, shape: { ...c.shape, thick: c.shape.thick * 0.62, loose: c.shape.loose * 0.7 } };
  const s = c.shape, out: Piece[] = [];
  if (c.crowd === 'scarf') return scarf(b);
  if (s.hem !== undefined) {
    out.push(torso(b, c, m));
    if (s.hood) out.push(hood(b, out[0]));
    if (s.sleeve) for (const sd of [0, 1]) out.push(tube(b, c, m, true, sd, -0.14, s.sleeve + 0.02));
  } else if (s.leg !== undefined) {
    for (const sd of [0, 1]) out.push(tube(b, c, m, false, sd, 0.0, s.leg + 0.015));
    out.push(seat(b, c, [...out]));
  }
  return out;
}

/** How deep (m, > 0 covered) a point of a piece lies under another piece worn over it. */
export function coverAt(b: Body, over: Cloth, p: Spot): number | null {
  const s = over.shape;
  if (over.crowd === 'scarf') return -1;
  if (s.hem === undefined) return null;
  if (p.part === 1) return ((s.sleeve || -0.11) - p.t) * b.armLen;
  const lo = s.skirt !== undefined && !s.front ? b.hipY - s.skirt * b.legLen : b.hipY + s.hem * b.torsoLen;
  let f = p.y - lo + 0.01;
  if (p.part === 0) f = Math.min(f, neckCut(b, over, p.x, p.z) + (s.neck === 'stand' ? 0.09 : -0.004) - p.y);
  if (s.front) f = Math.min(f, p.z - b.cz - 0.01);
  return f;
}
