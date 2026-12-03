// Long padded coat (롱패딩), the Seoul winter staple, built as its own garment
// around a Rocketbox body in its bind pose (A-pose):
//
//  * body shell: fitted from the body surface itself (dense samples on the body
//    triangles, smoothed upper envelope) plus ease, hanging straight from the
//    chest and flaring a little towards the mid-calf hem;
//  * shoulders: a rounded dome that follows the real shoulder slope from the
//    acromion up to a neckline that is low in front and high at the back;
//  * quilting as geometry: horizontal stitch lines every ~12 cm (sleeves ~8.5
//    cm), each channel puffed out along the surface normal and pinched at the
//    stitches, rings clustered at the stitches so the creases are crisp;
//  * set-in sleeves following the (smoothed) arm, tapering to a cuff with a
//    rolled edge, an inner return and a rib-knit storm cuff at the wrist;
//  * a tilted stand collar (one stitch, rolled top, lined inside), a padded
//    hood folded down on the upper back, a storm flap with snaps over the
//    front zip (its own strip of geometry), and a hem with real thickness.
//
// Skinning: the shell follows the spine by height, the shoulder dome leans on
// the clavicles, the skirt blends from the pelvis into the thighs (left/right
// by side, more towards the hem); sleeves follow the arm bones with blended
// elbows; the collar follows the neck. Body triangles inside the coat are
// removed (nothing pokes through, no z-fighting).
//
// Coat page layout (u, v; v = 1 at the top row): see REG. paintCoat() paints
// stitch lines, puckering, seams, pockets, snaps, rib knit and lining in the
// same places the geometry puts them (addPadding returns that layout).

import { BI } from '../humans/skeleton.mjs';

const TORSO = new Set(['root', 'spineLow', 'spineMid', 'chest'].map((b) => BI[b]));
const LEGS = new Set(['upperleg.L', 'lowerleg.L', 'upperleg.R', 'lowerleg.R'].map((b) => BI[b]));
const CLAV = new Set(['clavicle.L', 'clavicle.R'].map((b) => BI[b]));
const UPARM = new Set(['upperarm.L', 'upperarm.R'].map((b) => BI[b]));
const ARMS = { L: ['clavicle.L', 'upperarm.L', 'lowerarm.L', 'wrist.L'].map((b) => BI[b]), R: ['clavicle.R', 'upperarm.R', 'lowerarm.R', 'wrist.R'].map((b) => BI[b]) };
const TWO_PI = Math.PI * 2;

// Page regions [u0, u1, v0, v1].
export const REG = {
  torso: [0, 0.62, 0, 1],
  sleeveL: [0.62, 0.73, 0, 1],
  sleeveR: [0.73, 0.84, 0, 1],
  flap: [0.84, 0.89, 0, 1],
  collar: [0.89, 1, 0.55, 1],
  hood: [0.89, 1, 0.2, 0.55],
  rib: [0.89, 1, 0.1, 0.2],
  lining: [0.89, 1, 0, 0.1],
};
const IN_U = 0.003, IN_V = 0.006; // texel margins inside each region (mip bleeding)
const uvIn = (r, s, t) => {
  const R = REG[r];
  return [R[0] + IN_U + Math.min(1, Math.max(0, s)) * (R[1] - R[0] - 2 * IN_U), R[2] + IN_V + Math.min(1, Math.max(0, t)) * (R[3] - R[2] - 2 * IN_V)];
};

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const dom = (v) => v.skin[0][0];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** Merge weighted bone lists [[bone, weight]...] x factor; keep the 4 heaviest, normalised, heaviest first. */
const mix = (...lists) => {
  const m = new Map();
  for (const [list, k] of lists) for (const [b, w] of list) m.set(b, (m.get(b) ?? 0) + w * k);
  const out = [...m].filter((q) => q[1] > 1e-3).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const tot = out.reduce((s, q) => s + q[1], 0) || 1;
  return out.map(([b, w]) => [b, w / tot]);
};
const one = (bone) => [[BI[bone], 1]];
/** Puff of one quilted channel at f in 0..1 (0 and 1 = stitch lines). */
const channel = (f) => Math.pow(Math.max(0, Math.sin(Math.PI * f)), 0.7);
/** Parameters clustered at both ends of an interval (crisp stitch creases, soft puffs). */
const cosSpace = (k, K) => (1 - Math.cos((Math.PI * k) / K)) / 2;

/**
 * Adds the coat to `verts`/`tris` (in place). `pivot(bone)` gives bind-pose
 * joint positions (feet at y = 0, front = +z). Returns the layout the painter needs.
 */
export function addPadding(verts, tris, pivot, opt = {}) {
  const hem = opt.hem ?? 0.36;
  const gap = opt.gap ?? 0.018; // shell to body at the stitch lines
  const amp = opt.amp ?? 0.014; // down loft between stitches (body)
  const ampS = amp * 0.75; // sleeves
  const pitch = opt.pitch ?? 0.12;
  const pitchS = 0.085;
  const neck = pivot('neck');
  const pelvis = pivot('root');
  const chest = pivot('chest');
  const thighL = pivot('upperleg.L');
  const thighR = pivot('upperleg.R');
  const knee = (pivot('lowerleg.L')[1] + pivot('lowerleg.R')[1]) / 2;
  const shL = pivot('upperarm.L');
  const shR = pivot('upperarm.R');
  const leftSign = Math.sign(thighL[0] - thighR[0]) || 1;
  const hipY = (thighL[1] + thighR[1]) / 2;
  const cx = (pelvis[0] + chest[0]) / 2;
  const cz = (pelvis[2] + chest[2]) / 2;
  const yD = (shL[1] + shR[1]) / 2; // shoulder joints: the dome starts here
  const tipX = Math.max(Math.abs(shL[0] - cx), Math.abs(shR[0] - cx)) + 0.045; // acromion
  const armpitY = yD - 0.1;
  const coat = [];
  const all = (i) => (i >= verts.length ? coat[i - verts.length] : verts[i]);
  const pushV = (p, skin, auv, o) => {
    coat.push({ p, n: [0, 1, 0], uv: [0, 0], kind: 0, eye: false, skin, auv, part: 'coat', coat: true, o });
    return verts.length + coat.length - 1;
  };
  const newTris = [];
  const quad = (a, b, c, d) => newTris.push(a, b, c, b, d, c); // a b / c d (orientation fixed later)
  const strip = (A, B) => {
    for (let j = 0; j < A.length - 1; j++) quad(A[j], A[j + 1], B[j], B[j + 1]);
  };

  // ------------------------------------------------------------ body samples
  // Points spread over the body triangles (the mesh is coarse: vertices alone
  // miss most of the surface), classed by the triangle's dominant bone.
  const samples = []; // [x, y, z, cls] cls: 0 torso/legs/clavicles, 1 neck, 2 top of the upper arm
  for (let t = 0; t < tris.length; t += 3) {
    const vs = [verts[tris[t]], verts[tris[t + 1]], verts[tris[t + 2]]];
    if (vs.some((v) => v.coat) || vs.filter((v) => v.kind !== 0).length > 1) continue;
    const b = dom(vs.find((v) => v.kind === 0));
    let cls = -1;
    if (TORSO.has(b) || LEGS.has(b) || CLAV.has(b)) cls = 0;
    else if (b === BI.neck) cls = 1;
    else if (UPARM.has(b)) cls = 2;
    if (cls < 0) continue;
    const [A, B, C] = vs.map((v) => v.p);
    const e = Math.max(len(sub(A, B)), len(sub(B, C)), len(sub(C, A)));
    const n = Math.max(1, Math.ceil(e / 0.012));
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n - i; j++) {
        const u = i / n, w = j / n;
        const p = add(add(scale(A, 1 - u - w), scale(B, u)), scale(C, w));
        // Shoulder caps belong to the shell only above the joints and inside the acromion.
        if ((cls === 2 || CLAV.has(b)) && Math.abs(p[0] - cx) > tipX) continue;
        if (cls === 2 && p[1] < yD - 0.01) continue;
        samples.push([p[0], p[1], p[2], cls]);
      }
    }
  }

  // ------------------------------------------------------------ neckline
  // Neck centre and radii just above the neck joint; the neckline (collar seam)
  // is low in front and high at the back.
  let nx = 0, nz = 0, nn = 0;
  for (const [x, y, z, cls] of samples) if (cls === 1 && Math.abs(y - neck[1] - 0.03) < 0.02) (nx += x), (nz += z), nn++;
  const nc = nn ? [nx / nn, nz / nn] : [neck[0], neck[2]];
  let nrx = 0.055, nrz = 0.055;
  for (const [x, y, z, cls] of samples) {
    if (cls !== 1 || Math.abs(y - neck[1] - 0.03) > 0.02) continue;
    nrx = Math.max(nrx, Math.abs(x - nc[0]));
    nrz = Math.max(nrz, Math.abs(z - nc[1]));
  }
  // ------------------------------------------------- base radius field r(y, a)
  // a = 0 at the front (+z), increasing towards +x. 1 cm height bins.
  const NA = 96;
  const Y0 = hem - 0.03, Y1 = neck[1] + 0.09, DY = 0.01;
  const NY = Math.ceil((Y1 - Y0) / DY) + 1;
  const raw = Array.from({ length: NY }, () => new Float64Array(NA));
  const rawNeck = Array.from({ length: NY }, () => new Float64Array(NA));
  const angOf = (x, z) => (Math.atan2(x - cx, z - cz) + TWO_PI) % TWO_PI;
  for (const [x, y, z, cls] of samples) {
    const iy = Math.round((y - Y0) / DY);
    if (iy < 0 || iy >= NY) continue;
    const k = Math.round((angOf(x, z) / TWO_PI) * NA) % NA;
    if (cls === 1) {
      // The neck is measured around its own centre (the collar is centred there).
      const kn = Math.round((((Math.atan2(x - nc[0], z - nc[1]) + TWO_PI) % TWO_PI) / TWO_PI) * NA) % NA;
      rawNeck[iy][kn] = Math.max(rawNeck[iy][kn], Math.hypot(x - nc[0], z - nc[1]));
    } else raw[iy][k] = Math.max(raw[iy][k], Math.hypot(x - cx, z - cz));
  }
  const gauss = (arr, sigma) => {
    const R = Math.ceil(sigma * 2.5);
    const ker = [];
    for (let d = -R; d <= R; d++) ker.push(Math.exp(-(d * d) / (2 * sigma * sigma)));
    const ks = ker.reduce((a, b) => a + b, 0);
    const out = new Float64Array(arr.length);
    for (let k = 0; k < arr.length; k++) {
      let s = 0;
      for (let d = -R; d <= R; d++) s += arr[(k + d + arr.length) % arr.length] * ker[d + R];
      out[k] = s / ks;
    }
    return out;
  };
  const fillRing = (r) => {
    // Empty angle bins: interpolate around the ring between filled ones.
    const idx = [];
    for (let k = 0; k < NA; k++) if (r[k] > 0) idx.push(k);
    if (!idx.length) return false;
    for (let q = 0; q < idx.length; q++) {
      const a = idx[q], b = idx[(q + 1) % idx.length];
      const span = (b - a + NA) % NA || NA;
      for (let d = 1; d < span; d++) r[(a + d) % NA] = lerp(r[a], r[b], d / span);
    }
    return true;
  };
  const env = raw.map((r) => {
    const R = Float64Array.from(r);
    if (!fillRing(R)) return null;
    // Smooth upper envelope: never far below any sample, no bumps.
    let s = R;
    for (let it = 0; it < 4; it++) {
      s = gauss(s, 3);
      for (let k = 0; k < NA; k++) s[k] = Math.max(s[k], R[k] - 0.004);
    }
    return gauss(s, 2);
  });
  for (let i = 0; i < NY; i++) if (!env[i] && i > 0 && env[i - 1]) env[i] = Float64Array.from(env[i - 1]);
  for (let i = NY - 1; i >= 0; i--) if (!env[i]) env[i] = Float64Array.from(env[i + 1]);
  // Vertical: soft blur leaning on the local maximum (+-2 cm).
  const bodyR = env.map((_, i) => {
    const o = new Float64Array(NA);
    for (let k = 0; k < NA; k++) {
      let m = 0, s = 0, ws = 0;
      for (let d = -2; d <= 2; d++) m = Math.max(m, env[Math.min(NY - 1, Math.max(0, i + d))][k]);
      for (let d = -2; d <= 2; d++) {
        const w = Math.exp(-(d * d) / 3);
        s += Math.max(env[Math.min(NY - 1, Math.max(0, i + d))][k], m * 0.985) * w;
        ws += w;
      }
      o[k] = s / ws;
    }
    return o;
  });
  // Coat base (no loft): ease, straight hang below the armpits, A-line below the hips.
  const base = bodyR.map((r, i) => {
    const y = Y0 + i * DY;
    const o = new Float64Array(NA);
    const below = smooth(hipY + 0.02, hipY - 0.15, y);
    const d = Math.max(0, (hipY - y) / Math.max(0.1, hipY - hem));
    for (let k = 0; k < NA; k++) o[k] = (r[k] + gap + 0.022 * below) * (1 + 0.07 * d);
    return o;
  });
  for (let i = NY - 2; i >= 0; i--) {
    const y = Y0 + i * DY;
    if (y > armpitY) continue;
    const kStep = y > hipY ? 0.996 : 1.0;
    for (let k = 0; k < NA; k++) base[i][k] = Math.max(base[i][k], base[i + 1][k] * kStep);
  }
  const at = (field, y, a) => {
    const fy = Math.min(NY - 1.001, Math.max(0, (y - Y0) / DY));
    const i = Math.floor(fy), ty = fy - i;
    const fk = ((((a % TWO_PI) + TWO_PI) % TWO_PI) / TWO_PI) * NA;
    const k = Math.floor(fk) % NA, tk = fk - Math.floor(fk), k1 = (k + 1) % NA;
    const r0 = lerp(field[i][k], field[i][k1], tk), r1 = lerp(field[i + 1][k], field[i + 1][k1], tk);
    return lerp(r0, r1, ty);
  };
  const neckAt = (y, a) => {
    const i = Math.min(NY - 1, Math.max(0, Math.round((y - Y0) / DY)));
    const k = Math.round(((((a % TWO_PI) + TWO_PI) % TWO_PI) / TWO_PI) * NA) % NA;
    let m = 0;
    for (let d = -1; d <= 1; d++) for (let e = -3; e <= 3; e++) m = Math.max(m, rawNeck[Math.min(NY - 1, Math.max(0, i + d))][(k + e + NA) % NA]);
    return m;
  };

  const yNf = neck[1] - 0.025, yNb = neck[1] + 0.05; // front at the throat, back over the trapezius
  const backness = (a) => (1 - Math.cos(a)) / 2;
  const yN = (a) => lerp(yNf, yNb, Math.pow(backness(a), 0.6));
  const colR = (a) => {
    // Collar seam: an ellipse around the neck with room for the collar's own thickness.
    const ex = nrx + 0.045, ez = nrz + 0.045;
    return 1 / Math.hypot(Math.sin(a) / ex, Math.cos(a) / ez);
  };

  // ------------------------------------------------------------ torso rings
  // Stitch lines from the hem band up to the armpits; the top channel runs over
  // the shoulders into the collar seam.
  const stitches = [];
  for (let y = hem + 0.06; y < yD - 0.045; y += pitch) stitches.push(y);
  const lastSt = stitches[stitches.length - 1];
  const rings = []; // { y(a), s (dome param, -1 below), q (loft factor) }, hem -> neckline
  const K = 7;
  {
    const bands = [[hem, stitches[0], 'hem'], ...stitches.slice(0, -1).map((y, i) => [y, stitches[i + 1], 'ch'])];
    for (const [y0, y1, kind] of bands) {
      for (let k = 0; k < K; k++) {
        const f = cosSpace(k, K);
        const y = lerp(y0, y1, f);
        const q = kind === 'hem' && f < 0.5 ? 0.45 + 0.55 * channel(f) : channel(f);
        rings.push({ y: () => y, s: -1, q });
      }
    }
    // Top channel: last stitch -> shoulder joints (horizontal) -> dome to the neckline.
    const KT = 6, KD = 10;
    for (let k = 0; k < KT; k++) {
      const g = Math.min(1, 2 * cosSpace(k, KT * 2));
      const y = lerp(lastSt, yD, g);
      const f = 0.55 * ((y - lastSt) / (yD - lastSt));
      rings.push({ y: () => y, s: -1, q: channel(Math.min(0.5, f)) });
    }
    for (let k = 0; k <= KD; k++) {
      const ss = 1 - Math.pow(1 - k / KD, 1.3); // a little denser near the neckline
      const f = 0.55 + 0.45 * ss;
      rings.push({ y: (a) => lerp(yD, yN(a), ss), s: ss, q: 0.35 + 0.65 * channel(f) });
    }
  }
  const NR = rings.length;
  // Ring centre: torso axis, moving to the neck centre over the dome.
  const centre = (ri) => {
    const t = smooth(0, 1, Math.max(0, rings[ri].s));
    return [lerp(cx, nc[0], t), lerp(cz, nc[1], t)];
  };
  const DOME_P = 1.8; // superellipse: a natural sloping shoulder (2 = plain ellipse)
  const rawBaseR = (ri, a) => {
    const R = rings[ri];
    const y = R.y(a);
    if (R.s < 0) return at(base, y, a);
    // Dome: from the shoulder ring to the neckline, never closer than 1.2 cm
    // to the body (or 2.5 cm to the neck).
    // Radii measured around another centre o, converted to this ring's centre.
    const c = centre(ri);
    const rel = (o) => (o[0] - c[0]) * Math.sin(a) + (o[1] - c[1]) * Math.cos(a);
    const axis = [cx, cz];
    const relN = (Math.sin(a) * (cx - nc[0]) + Math.cos(a) * (cz - nc[1]));
    const rD = at(base, yD, a) + rel(axis);
    const rc = Math.max(colR(a), neckAt(yN(a), a) + 0.03, at(bodyR, yN(a), a) + relN + 0.012) + rel(nc);
    const s = R.s;
    const e = rc + (rD - rc) * Math.pow(Math.max(0, 1 - Math.pow(s, DOME_P)), 1 / DOME_P);
    return Math.max(e, s < 0.999 ? at(bodyR, y, a) + rel(axis) + 0.012 : 0, s > 0.6 ? neckAt(y, a) + rel(nc) + 0.025 : 0);
  };
  // Dome table: no shelves (an upper ring may step in by at most 3x its rise,
  // so a body point pushing one ring out widens the rings above it too), then
  // smoothed around (the body samples are sparse at the neck).
  const iD0 = rings.findIndex((r) => r.s >= 0);
  const domeT = [];
  {
    const toNc = (ri, a) => {
      const c = centre(ri);
      return (c[0] - nc[0]) * Math.sin(a) + (c[1] - nc[1]) * Math.cos(a);
    };
    const T = [];
    for (let ri = iD0; ri < NR; ri++) {
      const row = new Float64Array(NA);
      for (let b = 0; b < NA; b++) {
        const a = (b / NA) * TWO_PI;
        row[b] = rawBaseR(ri, a) + toNc(ri, a);
      }
      T.push(row);
    }
    for (let k = 1; k < T.length; k++) {
      for (let b = 0; b < NA; b++) {
        const a = (b / NA) * TWO_PI;
        const rise = Math.max(0, rings[iD0 + k].y(a) - rings[iD0 + k - 1].y(a));
        T[k][b] = Math.max(T[k][b], T[k - 1][b] - 3 * rise);
      }
    }
    T.forEach((row, k) => {
      const g = gauss(row, 2.5);
      const out = new Float64Array(NA);
      for (let b = 0; b < NA; b++) {
        const a = (b / NA) * TWO_PI;
        out[b] = Math.max(g[b], row[b] - 0.006) - toNc(iD0 + k, a);
      }
      domeT.push(out);
    });
  }
  const baseR = (ri, a) => {
    if (rings[ri].s < 0) return at(base, rings[ri].y(a), a);
    const row = domeT[ri - iD0];
    const fk = ((((a % TWO_PI) + TWO_PI) % TWO_PI) / TWO_PI) * NA;
    const k = Math.floor(fk) % NA;
    return lerp(row[k], row[(k + 1) % NA], fk - Math.floor(fk));
  };
  const basePos = (ri, a) => {
    const c = centre(ri);
    const r = baseR(ri, a);
    return [c[0] + Math.sin(a) * r, rings[ri].y(a), c[1] + Math.cos(a) * r];
  };
  const baseNormal = (ri, a) => {
    const da = 0.01;
    const Ta = sub(basePos(ri, a + da), basePos(ri, a - da));
    const Ti = sub(basePos(Math.min(NR - 1, ri + 1), a), basePos(Math.max(0, ri - 1), a));
    let n = norm(cross(Ti, Ta));
    const c = centre(ri);
    const p = basePos(ri, a);
    // Outward = away from the axis; facing up where the surface is nearly flat (dome top).
    const dr = dot(n, norm([p[0] - c[0], 0, p[2] - c[1]]));
    if (dr < -0.15 || (Math.abs(dr) <= 0.15 && n[1] < 0)) n = scale(n, -1);
    return n;
  };
  const evalRing = (ri, a, extra = 0) => {
    const n = baseNormal(ri, a);
    return { p: add(basePos(ri, a), scale(n, amp * rings[ri].q + extra)), n };
  };

  // ------------------------------------------------------------ skinning
  const spinePts = ['root', 'spineLow', 'spineMid', 'chest'].map((b) => [b, pivot(b)[1]]);
  const spineW = (y) => {
    if (y <= spinePts[0][1]) return one('root');
    for (let i = 0; i < spinePts.length - 1; i++) {
      if (y <= spinePts[i + 1][1]) {
        const t = smooth(0, 1, (y - spinePts[i][1]) / (spinePts[i + 1][1] - spinePts[i][1]));
        return mix([one(spinePts[i][0]), 1 - t], [one(spinePts[i + 1][0]), t]);
      }
    }
    return one('chest');
  };
  const collarSkin = (t) => mix([one('neck'), 0.3 + 0.25 * t], [one('chest'), 0.7 - 0.25 * t]);
  const torsoSkin = (y, a, p, s = -1) => {
    if (y >= hipY) {
      let sk = spineW(y);
      const side = Math.sin(a) * leftSign;
      const sh = smooth(armpitY - 0.04, yD + 0.03, y) * Math.pow(Math.abs(Math.sin(a)), 1.5);
      if (sh > 0.02) {
        const L = side > 0 ? 'L' : 'R';
        sk = mix([sk, 1 - 0.5 * sh], [one(`clavicle.${L}`), 0.42 * sh], [one(`upperarm.${L}`), 0.08 * sh * sh]);
      }
      if (s > 0) sk = mix([sk, 1 - smooth(0.55, 1, s)], [collarSkin(0), smooth(0.55, 1, s)]);
      return sk;
    }
    // Skirt: pelvis into the thighs, more towards the hem; left/right by side.
    const d = (hipY - y) / Math.max(0.1, hipY - hem);
    const kneeBoost = smooth(hipY, knee, y);
    const wLeg = Math.min(0.85, 0.2 + 0.45 * d + 0.2 * kneeBoost);
    const sL = smooth(-0.07, 0.07, (p[0] - cx) * leftSign);
    return mix([[[BI.root, 1 - wLeg], [BI['upperleg.L'], wLeg * sL], [BI['upperleg.R'], wLeg * (1 - sL)]], 1]);
  };

  // ------------------------------------------------------------ torso shell
  const NSEG = 56;
  const vTop = yNb - hem;
  const torsoV = (y) => (y - hem) / vTop;
  const angJ = (j) => Math.PI + (j / NSEG) * TWO_PI; // column 0 at the back seam, front at NSEG / 2
  const torsoIdx = [];
  for (let ri = 0; ri < NR; ri++) {
    const row = [];
    for (let j = 0; j <= NSEG; j++) {
      const a = angJ(j);
      const { p, n } = evalRing(ri, a);
      row.push(pushV(p, torsoSkin(p[1], a, p, rings[ri].s), uvIn('torso', j / NSEG, torsoV(p[1])), n));
    }
    torsoIdx.push(row);
  }
  for (let ri = 0; ri < NR - 1; ri++) strip(torsoIdx[ri], torsoIdx[ri + 1]);
  // Hem: rolled edge and an inner return (lining) so the shell has thickness.
  {
    const rowA = [], rowB = [];
    for (let j = 0; j <= NSEG; j++) {
      const a = angJ(j);
      const { p, n } = evalRing(0, a);
      const c = centre(0);
      const inw = norm([c[0] - p[0], 0, c[1] - p[2]]);
      const sk = torsoSkin(p[1], a, p);
      rowA.push(pushV(add(add(p, scale(inw, 0.008)), [0, -0.007, 0]), sk, uvIn('torso', j / NSEG, 0), [0, -1, 0]));
      rowB.push(pushV(add(add(p, scale(inw, 0.024)), [0, 0.035, 0]), sk, uvIn('lining', j / NSEG, 0.5), scale(n, -1)));
    }
    strip(rowA, torsoIdx[0]);
    strip(rowB, rowA);
  }

  // ------------------------------------------------------------ collar
  // Stand collar on the neckline: taller at the back, a single stitch, a
  // rolled top edge and a lined inside going back down to the seam.
  const colH = (a) => lerp(0.075, 0.1, Math.pow(backness(a), 0.8));
  const colTopFront = yNf + colH(0);
  const topRow = torsoIdx[NR - 1];
  const collarRows = [topRow];
  const colOuter = topRow.map((idx, j) => {
    const p0 = all(idx).p;
    const a = angJ(j);
    return { p0, out: norm([p0[0] - nc[0], 0, p0[2] - nc[1]]), h: colH(a), a };
  });
  const colAt = (j, t) => {
    const { p0, out, h } = colOuter[j];
    const q = 0.009 * Math.pow(Math.abs(Math.sin(TWO_PI * t)), 0.55) * (t < 0.5 ? smooth(0, 0.12, t) : 1);
    const flare = 0.012 * t * t - 0.006 * Math.sin(Math.PI * Math.min(1, t * 1.6));
    return add(p0, add(scale(out, q + flare), [0, h * t, 0]));
  };
  for (let k = 1; k <= 9; k++) {
    const t = k <= 4 ? cosSpace(k, 8) : 0.5 + cosSpace(k - 4, 10);
    collarRows.push(colOuter.map(({ out }, j) => pushV(colAt(j, t), collarSkin(t), uvIn('collar', j / NSEG, t * 0.6), out)));
  }
  {
    // Rolled top and the inside.
    const rim = [], inTop = [], inBot = [];
    colOuter.forEach(({ out, p0 }, j) => {
      const pt = colAt(j, 1);
      rim.push(pushV(add(pt, add(scale(out, -0.01), [0, 0.007, 0])), collarSkin(1), uvIn('collar', j / NSEG, 0.66), [0, 1, 0]));
      inTop.push(pushV(add(pt, add(scale(out, -0.021), [0, -0.003, 0])), collarSkin(1), uvIn('collar', j / NSEG, 0.72), scale(out, -1)));
      inBot.push(pushV(add(p0, add(scale(out, -0.024), [0, 0.012, 0])), collarSkin(0), uvIn('collar', j / NSEG, 1), scale(out, -1)));
    });
    collarRows.push(rim, inTop, inBot);
  }
  for (let k = 0; k < collarRows.length - 1; k++) strip(collarRows[k], collarRows[k + 1]);

  // ------------------------------------------------------------ storm flap
  // A strip over the front zip from the hem to the collar top: flat (it bridges
  // the quilting dips), stitched edges, snaps; its sides tuck into the shell.
  const flapW = 0.03;
  const across = [[-flapW - 0.004, -1], [-flapW, 0.003], [-flapW + 0.006, 0.0055], [0, 0.006], [flapW - 0.006, 0.0055], [flapW, 0.003], [flapW + 0.004, -1]];
  const flapS = (e) => (e + flapW + 0.004) / (2 * flapW + 0.008);
  const flapRows = [];
  const flapV = (y) => (y - hem) / (colTopFront + 0.004 - hem);
  for (let ri = 0; ri < NR; ri++) {
    const row = [];
    for (const [e, hgt] of across) {
      const a = e / baseR(ri, 0);
      const n0 = baseNormal(ri, a);
      const sD = smooth(0.3, 1, Math.max(0, rings[ri].s));
      const n = norm(add(scale(n0, 1 - sD), scale([Math.sin(a), 0, Math.cos(a)], sD)));
      // Rides over the puffs: follows 35% of the quilting dip; edges sink into the shell.
      const lift = hgt < 0 ? amp * rings[ri].q - 0.004 : amp * (0.35 * rings[ri].q + 0.62) + hgt;
      const p = add(basePos(ri, a), scale(n, lift));
      row.push(pushV(p, torsoSkin(p[1], a, p, rings[ri].s), uvIn('flap', flapS(e), flapV(p[1])), n));
    }
    flapRows.push(row);
  }
  {
    // Up the collar front.
    const jF = NSEG / 2;
    const { out } = colOuter[jF];
    const rCol = Math.hypot(colOuter[jF].p0[0] - nc[0], colOuter[jF].p0[2] - nc[1]);
    const colAtA = (a, t) => {
      // Collar surface between columns (a = 2 pi at the front centre).
      const fj = ((a - Math.PI) / TWO_PI) * NSEG;
      const j0 = Math.floor(fj), tj = fj - j0;
      const P0 = colAt(j0, t), P1 = colAt(j0 + 1, t);
      const o = norm(add(scale(colOuter[j0].out, 1 - tj), scale(colOuter[j0 + 1].out, tj)));
      return { p: add(scale(P0, 1 - tj), scale(P1, tj)), o };
    };
    const topLift = amp * (0.62 - 0.65 * rings[NR - 1].q);
    for (let k = 1; k <= 6; k++) {
      const t = (k / 6) * 0.95;
      const row = [];
      for (const [e, hgt] of across) {
        const { p: pc, o } = colAtA(TWO_PI + e / rCol, t);
        const h = hgt < 0 ? -0.004 : hgt + 0.001 + (topLift - 0.001) * (1 - t) * (1 - t);
        const p = add(pc, scale(o, h));
        row.push(pushV(p, collarSkin(t), uvIn('flap', flapS(e), flapV(p[1])), o));
      }
      flapRows.push(row);
    }
    for (let k = 0; k < flapRows.length - 1; k++) strip(flapRows[k], flapRows[k + 1]);
    // Ends: down over the hem edge, over the collar rim.
    const bot = flapRows[0].map((i) => {
      const v = all(i);
      return pushV(add(v.p, [0, -0.006, 0]), v.skin, v.auv, [0, -1, 0]);
    });
    strip(bot, flapRows[0]);
    const last = flapRows[flapRows.length - 1];
    const cap = last.map((i) => {
      const v = all(i);
      return pushV(add(v.p, add(scale(out, -0.009), [0, 0.004, 0])), v.skin, v.auv, [0, 1, 0]);
    });
    strip(last, cap);
  }

  // ------------------------------------------------------------ hood (down)
  // A padded hood folded on the upper back, hanging from the collar seam.
  const surfaceAt = (y, a) => {
    // Interpolate the shell between the rings bracketing height y at angle a.
    let ri = 0;
    while (ri < NR - 2 && rings[ri + 1].y(a) < y) ri++;
    const y0 = rings[ri].y(a), y1 = rings[ri + 1].y(a);
    const t = Math.min(1, Math.max(0, (y - y0) / Math.max(1e-6, y1 - y0)));
    const A = evalRing(ri, a), B = evalRing(ri + 1, a);
    return { p: add(scale(A.p, 1 - t), scale(B.p, t)), n: norm(add(scale(A.n, 1 - t), scale(B.n, t))), s: lerp(rings[ri].s, rings[ri + 1].s, t) };
  };
  {
    const NU = 18, NV = 14;
    const hTop = yNb - 0.012, hH = 0.22, hW = 0.15;
    const iShoulder = rings.findIndex((r) => r.s >= 0);
    const rRef = baseR(iShoulder, Math.PI);
    const grid = [];
    for (let iv = 0; iv <= NV; iv++) {
      const v = iv / NV;
      const row = [];
      for (let iu = 0; iu <= NU; iu++) {
        const u = (iu / NU) * 2 - 1; // -1..1 across
        const ue = u * 1.04, ve = v * 1.04 - 0.02;
        const w = ve * 2 - 1;
        const y = hTop - ve * hH;
        const a = Math.PI + (ue * hW * (1 - 0.42 * v * v)) / rRef;
        const S = surfaceAt(y, a);
        const sup = 1 - (Math.pow(Math.abs(ue), 3) + Math.pow(Math.abs(w), 3.5));
        let th = sup > 0 ? 0.034 * Math.pow(sup, 0.4) : 0;
        th += 0.013 * Math.exp(-Math.pow((v - 0.1) / 0.07, 2)) * Math.max(0, 1 - ue * ue); // folded rim
        th = Math.max(-0.006, th - 0.006);
        const p = add(S.p, scale(S.n, th));
        row.push(pushV(p, torsoSkin(y, a, p, S.s), uvIn('hood', (u + 1) / 2, v), S.n));
      }
      grid.push(row);
    }
    for (let iv = 0; iv < NV; iv++) strip(grid[iv], grid[iv + 1]);
  }

  // ------------------------------------------------------------ sleeves
  const sleeveInfo = {};
  for (const [s, bones] of Object.entries(ARMS)) {
    const pS = pivot(`upperarm.${s}`);
    const pE = pivot(`lowerarm.${s}`);
    const pW = pivot(`wrist.${s}`);
    const lU = len(sub(pE, pS)), lF = len(sub(pW, pE));
    const dirU = norm(sub(pE, pS)), dirF = norm(sub(pW, pE));
    const s0 = -0.01; // start at the shoulder joint
    const sEnd = lU + lF * 0.9; // cuff edge, just above the wrist
    const polyAt = (d) => (d <= lU ? add(pS, scale(dirU, d)) : add(pE, scale(dirF, d - lU)));
    // Smoothed centre line (rounded elbow).
    const lineAt = (d) => {
      let acc = [0, 0, 0], ws = 0;
      for (let k = -6; k <= 6; k++) {
        const w = Math.exp(-(k * k) / 12);
        acc = add(acc, scale(polyAt(d + k * 0.01), w));
        ws += w;
      }
      return scale(acc, 1 / ws);
    };
    // Rings: a cap channel at the shoulder, channels every pitchS, a cuff band.
    const st = [];
    for (let d = sEnd - 0.045; d > s0 + 0.075; d -= pitchS) st.push(d);
    st.reverse(); // shoulder -> cuff
    const sr = [];
    const bandsS = [[s0, st[0], 'cap'], ...st.slice(0, -1).map((d, i) => [d, st[i + 1], 'ch']), [st[st.length - 1], sEnd, 'cuff']];
    const KS = 7;
    for (const [d0, d1, kind] of bandsS) {
      for (let k = 0; k < KS; k++) {
        const f = cosSpace(k, KS);
        const q = kind === 'cap' && f < 0.5 ? 0.85 + 0.15 * channel(f) : kind === 'cuff' && f > 0.5 ? 0.5 + 0.5 * channel(f) : channel(f);
        sr.push({ d: lerp(d0, d1, f), q });
      }
    }
    sr.push({ d: sEnd, q: 0.5 });
    // Arm samples for the radius.
    const armPts = [];
    for (let t = 0; t < tris.length; t += 3) {
      const vs = [verts[tris[t]], verts[tris[t + 1]], verts[tris[t + 2]]];
      if (vs.some((v) => v.coat) || !bones.slice(1, 3).includes(dom(vs[0]))) continue;
      const [A, B, C] = vs.map((v) => v.p);
      const n = Math.max(1, Math.ceil(Math.max(len(sub(A, B)), len(sub(B, C)), len(sub(C, A))) / 0.012));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) armPts.push(add(add(scale(A, 1 - (i + j) / n), scale(B, i / n)), scale(C, j / n)));
    }
    const armR = (c, dir) => {
      let r = 0.03;
      for (const p of armPts) {
        const d = sub(p, c);
        const al = dot(d, dir);
        if (Math.abs(al) > 0.02) continue;
        r = Math.max(r, len(sub(d, scale(dir, al))));
      }
      return r;
    };
    const frames = [];
    let ref = null;
    for (const q of sr) {
      const c = lineAt(q.d);
      const dir = norm(sub(lineAt(q.d + 0.01), lineAt(q.d - 0.01)));
      if (!ref) {
        // Column 0 on the inner side of the arm (towards the body).
        const toBody = sub([cx, c[1] - 0.2, cz], c);
        ref = norm(sub(toBody, scale(dir, dot(toBody, dir))));
      } else ref = norm(sub(ref, scale(dir, dot(ref, dir)))); // parallel transport
      frames.push({ c, dir, ref, bx: cross(dir, ref), rArm: armR(c, dir), d: q.d, q: q.q });
    }
    // Radius: smoothed arm envelope + ease, tapering to the cuff.
    const rr = frames.map((f) => f.rArm);
    const L = sEnd - s0;
    frames.forEach((f, i) => {
      let m = 0;
      for (let k = -3; k <= 3; k++) m = Math.max(m, rr[Math.min(rr.length - 1, Math.max(0, i + k))]);
      const t = (f.d - s0) / L;
      f.r = Math.max(Math.min(m, 0.066) + 0.014, lerp(0.074, 0.054, Math.pow(t, 0.9)));
    });
    for (let i = 1; i < frames.length; i++) if ((frames[i].d - s0) / L > 0.35) frames[i].r = Math.min(frames[i].r, frames[i - 1].r + 0.0015);
    const NS = 28;
    const skinAt = (d) => {
      // The cap stays with the shoulder when the arm comes down from the A-pose.
      if (d < 0.13) return mix([one(`clavicle.${s}`), 0.75 * (1 - smooth(-0.01, 0.13, d))], [one(`upperarm.${s}`), smooth(-0.04, 0.13, d) + 0.25]);
      if (d > sEnd - 0.03) return mix([one(`lowerarm.${s}`), 0.85], [one(`wrist.${s}`), 0.15]);
      const e = smooth(lU - 0.06, lU + 0.06, d);
      return mix([one(`upperarm.${s}`), 1 - e], [one(`lowerarm.${s}`), e]);
    };
    const reg = s === 'L' ? 'sleeveL' : 'sleeveR';
    const ringAt = (f, rad, uvT, regName = reg, sk = skinAt(f.d), outSign = 1) => {
      const row = [];
      for (let j = 0; j <= NS; j++) {
        const a = (j / NS) * TWO_PI;
        const o = add(scale(f.ref, Math.cos(a)), scale(f.bx, Math.sin(a)));
        row.push(pushV(add(f.c, scale(o, rad)), sk, uvIn(regName, j / NS, uvT), scale(o, outSign)));
      }
      return row;
    };
    const rows = frames.map((f) => ringAt(f, f.r + ampS * f.q, 1 - (f.d - s0) / L));
    {
      // Closed, rounded start (no open tube end shows when the arm comes down).
      const f0 = frames[0];
      const r0 = f0.r + ampS * f0.q;
      const capRows = [];
      for (let k = 3; k >= 1; k--) {
        const ph = (k / 4) * (Math.PI / 2);
        const row = [];
        for (let j = 0; j <= NS; j++) {
          const a = (j / NS) * TWO_PI;
          const o = add(scale(f0.ref, Math.cos(a)), scale(f0.bx, Math.sin(a)));
          const p = add(add(f0.c, scale(o, r0 * Math.cos(ph))), scale(f0.dir, -0.6 * r0 * Math.sin(ph)));
          row.push(pushV(p, skinAt(f0.d), uvIn(reg, j / NS, 1), norm(add(scale(o, Math.cos(ph)), scale(f0.dir, -Math.sin(ph))))));
        }
        capRows.push(row);
      }
      const pole = pushV(add(f0.c, scale(f0.dir, -0.6 * r0)), skinAt(f0.d), uvIn(reg, 0.5, 1), scale(f0.dir, -1));
      for (let k = 0; k < capRows.length - 1; k++) strip(capRows[k], capRows[k + 1]);
      strip(capRows[capRows.length - 1], rows[0]);
      for (let j = 0; j < NS; j++) newTris.push(pole, capRows[0][j], capRows[0][j + 1]);
    }
    for (let i = 0; i < rows.length - 1; i++) strip(rows[i], rows[i + 1]);
    // Cuff: rolled edge, inner return, then the rib-knit storm cuff.
    const fe = frames[frames.length - 1];
    const moved = (dd) => ({ ...fe, c: add(fe.c, scale(fe.dir, dd)) });
    const edge = ringAt(moved(0.005), fe.r + ampS * 0.5 - 0.007, 0);
    const ret = ringAt(moved(-0.03), fe.r - 0.012, 0.5, 'lining', undefined, -1);
    strip(rows[rows.length - 1], edge);
    strip(edge, ret);
    const rW = armR(lineAt(sEnd + 0.02), fe.dir);
    const ribSk = mix([one(`lowerarm.${s}`), 0.7], [one(`wrist.${s}`), 0.3]);
    const ribRows = [
      [-0.05, rW + 0.012, 0],
      [-0.01, rW + 0.007, 0.35],
      [0.02, rW + 0.005, 0.85],
      [0.025, rW + 0.002, 1],
      [0.022, rW - 0.002, 1],
    ].map(([dd, rad, t]) => ringAt(moved(dd), rad, t, 'rib', ribSk));
    for (let i = 0; i < ribRows.length - 1; i++) strip(ribRows[i], ribRows[i + 1]);
    sleeveInfo[s] = { L, stitches: st.map((d) => 1 - (d - s0) / L), patch: s === 'L' ? 1 - (0.1 - s0) / L : null, elbow: 1 - (lU - s0) / L };

    // Remove the arm's own skin inside the sleeve and rib (keep the hands).
    for (let t = tris.length - 3; t >= 0; t -= 3) {
      const vs = [verts[tris[t]], verts[tris[t + 1]], verts[tris[t + 2]]];
      if (vs.some((v) => v.coat)) continue;
      const inside = vs.every((v) => {
        if (!bones.slice(1).includes(dom(v))) return false;
        const de = sub(v.p, fe.c);
        const ae = dot(de, fe.dir);
        // Under the rib (shirt cuffs included); the hand starts at the wrist joint.
        if (ae > -0.06) return ae < 0.021 && len(sub(de, scale(fe.dir, ae))) < rW + 0.012;
        if (dom(v) === bones[3]) return false;
        let best = Infinity, rad = 0;
        for (const f of frames) {
          const d = sub(v.p, f.c);
          const al = dot(d, f.dir);
          if (Math.abs(al) < 0.05 && Math.abs(al) < best) {
            best = Math.abs(al);
            rad = f.r - len(sub(d, scale(f.dir, al)));
          }
        }
        return best < Infinity && rad > 0.008;
      });
      if (inside) tris.splice(t, 3);
    }
  }

  // ------------------------------------------------------------ orient + normals
  for (let t = 0; t < newTris.length; t += 3) {
    const A = all(newTris[t]), B = all(newTris[t + 1]), C = all(newTris[t + 2]);
    const n = cross(sub(B.p, A.p), sub(C.p, A.p));
    if (dot(n, add(add(A.o, B.o), C.o)) < 0) {
      const tmp = newTris[t + 1];
      newTris[t + 1] = newTris[t + 2];
      newTris[t + 2] = tmp;
    }
  }
  const acc = coat.map(() => [0, 0, 0]);
  for (let t = 0; t < newTris.length; t += 3) {
    const ids = [newTris[t], newTris[t + 1], newTris[t + 2]];
    const [a, b, c] = ids.map((i) => all(i).p);
    const n = cross(sub(b, a), sub(c, a));
    for (const i of ids) if (i >= verts.length) acc[i - verts.length] = add(acc[i - verts.length], n);
  }
  coat.forEach((v, i) => {
    v.n = len(acc[i]) > 1e-12 ? norm(acc[i]) : norm(v.o);
    delete v.o;
  });

  // ------------------------------------------------------------ hidden body
  const insideShell = (p) => {
    if (p[1] < hem + 0.03) return false;
    const a = angOf(p[0], p[2]);
    let ri = -1;
    for (let k = 0; k < NR - 1; k++) if (rings[k].y(a) <= p[1] && rings[k + 1].y(a) > p[1]) ri = k;
    if (ri < 0 || ri >= NR - 2) return false;
    const c = centre(ri);
    return Math.hypot(p[0] - c[0], p[2] - c[1]) < baseR(ri, a) - 0.006;
  };
  // Clothes under the collar (hoodie hoods, shirt collars) poking through it.
  const underCollar = (p) => {
    const a = (Math.atan2(p[0] - nc[0], p[2] - nc[1]) + TWO_PI) % TWO_PI;
    if (p[1] < yN(a) - 0.04 || p[1] > yN(a) + colH(a) + 0.02) return false;
    return Math.hypot(p[0] - nc[0], p[2] - nc[1]) > Math.min(nrx, nrz) + 0.008;
  };
  for (let t = tris.length - 3; t >= 0; t -= 3) {
    const vs = [verts[tris[t]], verts[tris[t + 1]], verts[tris[t + 2]]];
    if (vs.some((v) => v.coat || v.kind !== 0)) continue;
    const inside = vs.every((v) => {
      const b = dom(v);
      if (TORSO.has(b) || CLAV.has(b)) return insideShell(v.p) || underCollar(v.p);
      if (LEGS.has(b) || UPARM.has(b)) return insideShell(v.p);
      return false;
    });
    if (inside) tris.splice(t, 3);
  }
  for (const v of coat) verts.push(v);
  for (const i of newTris) tris.push(i);

  // Layout for the painter (region-local s, t).
  const yP = hipY - 0.02;
  const snaps = [];
  for (let i = 0; i < stitches.length - 1; i++) snaps.push(flapV((stitches[i] + stitches[i + 1]) / 2));
  snaps.push(flapV((lastSt + yD) / 2), flapV(yNf + colH(0) * 0.55));
  if (process.env.PADDBG) console.log(`  coat: ${coat.length} verts, ${newTris.length / 3} tris, ${stitches.length} stitches, ${NR} rings`);
  return {
    hem,
    torso: {
      height: vTop,
      circ: TWO_PI * at(base, chest[1], 0) * 0.92 + 0.15,
      stitches: stitches.map(torsoV),
      pocket: { t0: torsoV(yP - 0.13), t1: torsoV(yP + 0.06), s: 0.5 + 0.125 },
      vent: torsoV(hem + 0.24),
    },
    sleeve: sleeveInfo,
    flap: { len: colTopFront + 0.004 - hem, width: 2 * flapW + 0.008, snaps },
  };
}

/**
 * Paints the coat page (w x h RGBA colour; normal RG + specular B), region by
 * region, matching the layout returned by addPadding.
 */
export function paintCoat(w, h, colour, L) {
  const C = new Uint8Array(w * h * 4);
  const N = new Uint8Array(w * h * 4);
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const G = 128;
  const noise = new Float32Array(G * G).map(() => rnd());
  const nz = (x, y) => {
    // Smooth value noise, wrapping.
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const g = (i, j) => noise[(j & (G - 1)) * G + (i & (G - 1))];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(g(xi, yi), g(xi + 1, yi), sx), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), sx), sy);
  };
  const lumC = 0.2126 * colour[0] + 0.7152 * colour[1] + 0.0722 * colour[2];
  const dark = lumC < 90;
  // Thread: a touch lighter than the fabric on dark coats, darker on light ones.
  const thread = dark ? colour.map((c) => c * 1.3 + 10) : colour.map((c) => c * 0.72);
  const lining = colour.map((c) => c * (dark ? 0.8 : 0.86));
  const creaseK = dark ? 0.22 : 0.12;
  const rib = colour.map((c) => c * (dark ? 0.8 : 0.55));
  const regionOf = (u, v) => {
    for (const [k, R] of Object.entries(REG)) if (u >= R[0] && u <= R[1] && v >= R[2] && v <= R[3]) return k;
    return 'torso';
  };
  const local = (k, u, v) => {
    const R = REG[k];
    return [(u - R[0] - IN_U) / (R[1] - R[0] - 2 * IN_U), (v - R[2] - IN_V) / (R[3] - R[2] - 2 * IN_V)];
  };
  // Across a stitch line at distance d (metres): crease occlusion, dashed thread, pull wrinkles.
  const stitchAt = (d, along) => {
    const ad = Math.abs(d);
    return {
      crease: 1 - creaseK * Math.exp(-Math.pow(ad / 0.01, 2)),
      line: Math.exp(-Math.pow(ad / 0.0016, 2)) * (Math.sin((along * TWO_PI) / 0.006) > -0.3 ? 1 : 0.5),
      pucker: Math.exp(-ad / 0.01) * Math.sin((along * TWO_PI) / 0.016 + 3 * nz(along * 40, 3.7)),
    };
  };
  const nearest = (list, x) => list.reduce((m, y) => (Math.abs(x - y) < Math.abs(m) ? x - y : m), Infinity);
  for (let y = 0; y < h; y++) {
    const v = 1 - (y + 0.5) / h;
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w;
      const k = regionOf(u, v);
      let [s, t] = local(k, u, v);
      s = Math.min(1, Math.max(0, s));
      t = Math.min(1, Math.max(0, t));
      let col = colour.slice();
      let shade = 1, nx = 0, ny = 0, spec = 120, lineK = 0;
      const wr = nz(s * 23 + (k === 'torso' ? 0 : 50), t * 31) - 0.5; // soft wrinkles
      if (k === 'torso' || k === 'sleeveL' || k === 'sleeveR') {
        const T = L.torso;
        const torso = k === 'torso';
        const sl = torso ? null : L.sleeve[k === 'sleeveL' ? 'L' : 'R'];
        const lenM = torso ? T.height : sl.L;
        const circ = torso ? T.circ : 0.5;
        const along = s * circ;
        const d = nearest(torso ? T.stitches : sl.stitches, t) * lenM;
        const S = stitchAt(d, along);
        shade *= S.crease;
        lineK = S.line;
        nx += 0.22 * S.pucker + 0.12 * wr;
        ny += 0.12 * Math.sign(d) * Math.exp(-Math.abs(d) / 0.006) + 0.1 * (nz(s * 9 + 7, t * 14) - 0.5);
        spec = 95 + 70 * (1 - Math.exp(-Math.abs(d) / 0.03)); // nylon sheen on the puffs
        if (torso) {
          // Side seams with a two-way vent zip at the hem.
          for (const sc of [0.25, 0.75]) {
            const ds = (s - sc) * circ;
            const ad = Math.abs(ds);
            if (ad < 0.004) shade *= 0.9;
            if (Math.abs(ad - 0.0035) < 0.0011) lineK = Math.max(lineK, 0.7);
            if (t < T.vent && ad < 0.006) {
              const tooth = Math.sin((t * lenM * TWO_PI) / 0.004) > 0;
              col = dark ? [20, 20, 22] : colour.map((c) => c * 0.5);
              shade = ad < 0.0025 ? (tooth ? 0.9 : 0.55) : 0.75;
              spec = 150;
              nx = Math.sign(ds) * 0.3;
              lineK = 0;
            }
            if (Math.abs(t - T.vent) * lenM < 0.006 && ad < 0.006) (col = [140, 140, 145]), (shade = 1), (spec = 220); // slider
          }
          // Hand-warmer pockets: slanted zipped welts, top leaning to the side seam.
          const P = T.pocket;
          const tt = (t - P.t0) / (P.t1 - P.t0);
          if (tt >= 0 && tt <= 1) {
            for (const sgn of [-1, 1]) {
              const sc = 0.5 + sgn * (P.s - 0.5 + tt * 0.035);
              const ds = (s - sc) * circ;
              const ad = Math.abs(ds);
              if (ad < 0.009) {
                shade *= ad < 0.0018 ? 0.35 : 0.92; // the zip line and the welt
                nx = ad < 0.0018 ? 0 : Math.sign(ds) * 0.35 * (1 - ad / 0.009);
                spec = ad < 0.0018 ? 60 : 130;
                lineK = Math.abs(ad - 0.0075) < 0.001 ? 0.8 : 0;
              }
              if (tt > 0.92 && tt < 0.99 && ad < 0.004) (col = [125, 126, 130]), (shade = 1), (spec = 210), (lineK = 0); // zip pull
            }
          }
        } else {
          // Underarm seam (column 0 / 1), elbow compression wrinkles, the unbranded patch.
          const ds = Math.min(s, 1 - s) * circ;
          if (ds < 0.003) shade *= 0.88;
          if (Math.abs(ds - 0.0035) < 0.001) lineK = Math.max(lineK, 0.6);
          const e = Math.exp(-Math.pow(((t - sl.elbow) * lenM) / 0.06, 2));
          nx += 0.25 * e * Math.sin((t * lenM * TWO_PI) / 0.022 + 4 * nz(s * 6, 9));
          if (sl.patch !== null) {
            const dx = (s - 0.5) * circ, dy = (t - sl.patch) * lenM;
            if (Math.abs(dx) < 0.028 && Math.abs(dy) < 0.016) {
              col = dark ? [44, 45, 48] : colour.map((c) => c * 0.88);
              spec = 70;
              nx = ny = 0;
              shade = 1;
              lineK = Math.abs(Math.abs(dx) - 0.025) < 0.001 || Math.abs(Math.abs(dy) - 0.013) < 0.001 ? 0.7 : 0;
            }
          }
        }
      } else if (k === 'flap') {
        const F = L.flap;
        const ds = (s - 0.5) * F.width;
        const along = t * F.len;
        const edge = smooth(F.width / 2 - 0.01, F.width / 2, Math.abs(ds));
        if (Math.abs(Math.abs(ds) - (F.width / 2 - 0.009)) < 0.0012 && Math.sin((along * TWO_PI) / 0.006) > -0.3) lineK = 0.75;
        shade *= 1 - 0.25 * edge;
        nx = 0.25 * edge * Math.sign(ds) + 0.06 * wr;
        ny = 0.05 * (nz(s * 4, t * 60) - 0.5);
        // Snaps (metal caps with a rim), on the puffs.
        for (const sv of F.snaps) {
          const dy = (t - sv) * F.len;
          const r = Math.hypot(ds, dy);
          if (r < 0.0075) {
            const domeK = Math.sqrt(Math.max(0, 1 - (r / 0.0075) ** 2));
            col = dark ? [58, 58, 62] : [168, 162, 150];
            shade = r > 0.0062 ? 0.6 : 0.75 + 0.45 * domeK;
            nx = (ds / 0.0075) * 0.6;
            ny = (dy / 0.0075) * 0.6;
            spec = 230;
            lineK = 0;
          }
        }
      } else if (k === 'collar') {
        // Outside 0..0.6 (one stitch at 0.3), rolled rim 0.6..0.7, lining 0.7..1.
        if (t < 0.62) {
          const d = (t / 0.6 - 0.5) * 0.08;
          const S = stitchAt(d, s * 0.45);
          shade *= S.crease;
          lineK = S.line;
          nx = 0.18 * S.pucker + 0.1 * wr;
          spec = 95 + 60 * (1 - Math.exp(-Math.abs(d) / 0.02));
        } else if (t < 0.7) {
          spec = 130;
          if (Math.abs(t - 0.645) < 0.006) lineK = 0.5;
        } else {
          // Brushed lining at the chin: matte, a little lighter.
          col = lining;
          spec = 60;
          nx = 0.08 * wr;
          shade *= 1.08 + 0.1 * (nz(s * 90, t * 40) - 0.5);
        }
      } else if (k === 'hood') {
        // Three panels: a centre seam and two side seams, soft folds.
        const ds = (s - 0.5) * 0.3;
        for (const sc of [-0.055, 0, 0.055]) {
          const S = stitchAt((ds - sc * (1 - 0.4 * t * t)) * 0.6, t * 0.22);
          shade *= 1 - (1 - S.crease) * 0.5;
          lineK = Math.max(lineK, S.line * 0.8);
          nx += 0.1 * S.pucker;
        }
        nx += 0.16 * wr;
        ny += 0.12 * (nz(s * 5 + 3, t * 7) - 0.5);
        spec = 105;
        // The folded opening: lining showing at the top edge.
        if (t < 0.07) (col = lining), (shade *= 0.85), (spec = 70);
        if (Math.abs(t - 0.07) < 0.008) lineK = 0.6;
      } else if (k === 'rib') {
        col = rib;
        const ph = Math.sin((s * 0.2 * TWO_PI) / 0.004);
        nx = 0.55 * ph;
        shade = 0.85 + 0.15 * ph;
        spec = 40;
      } else {
        col = lining;
        spec = 70;
        nx = 0.06 * wr;
      }
      shade *= 1 + 0.08 * (nz(s * 60, t * 60) - 0.5);
      let out = col.map((c) => c * shade);
      if (lineK) out = out.map((c, i) => lerp(c, thread[i] * shade, lineK));
      const o = (y * w + x) * 4;
      C.set([...out.map((c) => Math.max(0, Math.min(255, Math.round(c)))), 255], o);
      N.set([Math.round(128 + Math.max(-1, Math.min(1, nx)) * 127), Math.round(128 + Math.max(-1, Math.min(1, ny)) * 127), Math.round(Math.max(0, Math.min(255, spec))), 255], o);
    }
  }
  return { C, N };
}
