// East Asian face shape from real-photo statistics.
//
// face_stats.json (face_stats.py): mean 3D MediaPipe face mesh (478 landmarks) of East Asian and of
// White adults in FairFace photographs (CC BY 4.0), near-frontal, neutral expression, in an
// eye-centred frame scaled by the inter-pupil distance (IPD). Their difference is the average
// shape change between the two groups: wider-set inner eye corners, lower eye opening, more
// upturned outer corners, more space between brow and lid (fuller upper lid), broader nose and face.
// face_fit.json (face_fit.py): the same 478 landmarks located on each Rocketbox head (render +
// MediaPipe, lifted back onto the mesh).
//
// Depth: MediaPipe's z for one face is a prior (0.00 correlation with the true surface on the
// Rocketbox heads), so the depth part comes from MakeHuman's asian/caucasian targets (CC0, face_mh.py),
// scaled by the factor that matches their frontal part to the photographs (corr 0.80 m / 0.65 f).
// Each head is scored against the other Rocketbox heads on the frontal measures that differ
// consistently in the photographs, and moved by a multiple of the difference: most for the most
// European proportions, least for heads that already read East Asian. The landmark displacements are
// interpolated over the head by a 3D thin-plate spline, faded out away from the face, with the
// neck seam frozen, eyeballs kept and the lids held outside the eyeballs.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { v3 } from '../humans/math.mjs';

const IRIS = new Set([468, 469, 470, 471, 472, 473, 474, 475, 476, 477]);
let STATS = null, FIT = null;
/** The heads every score is measured against (face_fit.json): the second set does not move the first's. */
let POP = null;


function load(dir) {
  if (STATS) return;
  const s = join(dir, 'face_stats.json'), f = join(dir, 'face_fit.json');
  if (!existsSync(s) || !existsSync(f)) throw new Error('face_stats.json / face_fit.json missing (run face_stats.py, face_fit.py)');
  STATS = JSON.parse(readFileSync(s, 'utf8'));
  FIT = JSON.parse(readFileSync(f, 'utf8'));
  POP = Object.keys(FIT).filter((r) => !r.startsWith('_'));
  // The heads of the second set (build_people.mjs SECOND).
  const g = join(dir, 'face_fit_b.json');
  if (existsSync(g)) {
    const b = JSON.parse(readFileSync(g, 'utf8'));
    Object.assign(FIT._uv, b._uv);
    for (const [k, v] of Object.entries(b)) if (!k.startsWith('_')) FIT[k] = v;
  }
}

/** Eye-centred frame of 478 landmarks (same construction as face_stats.py `normalise`). */
function frame(P) {
  const c = v3.scale(v3.add(P[468], P[473]), 0.5);
  const xr = v3.sub(P[473], P[468]);
  const ipd = Math.hypot(...xr);
  const x = v3.scale(xr, 1 / ipd);
  let up = v3.sub(P[9], P[152]);
  up = v3.norm(v3.sub(up, v3.scale(x, v3.dot(up, x))));
  const z = v3.cross(x, up);
  const toLocal = (p) => {
    const d = v3.sub(p, c);
    return [v3.dot(d, x) / ipd, v3.dot(d, up) / ipd, v3.dot(d, z) / ipd];
  };
  const toWorldVec = (d) => v3.scale(v3.add(v3.add(v3.scale(x, d[0]), v3.scale(up, d[1])), v3.scale(z, d[2])), ipd);
  return { c, ipd, toLocal, toWorldVec };
}

/** Solve A x = b (dense, partial pivoting); A is n x n (array of Float64Array rows), b n x m. */
function solve(A, B) {
  const n = A.length, m = B[0].length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]];
    [B[i], B[p]] = [B[p], B[i]];
    const d = A[i][i];
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / d;
      if (!f) continue;
      const Ar = A[r], Ai = A[i];
      for (let c = i; c < n; c++) Ar[c] -= f * Ai[c];
      for (let c = 0; c < m; c++) B[r][c] -= f * B[i][c];
    }
  }
  const X = Array.from({ length: n }, () => new Float64Array(m));
  for (let i = n - 1; i >= 0; i--) {
    for (let c = 0; c < m; c++) {
      let s = B[i][c];
      for (let k = i + 1; k < n; k++) s -= A[i][k] * X[k][c];
      X[i][c] = s / A[i][i];
    }
  }
  return X;
}

/**
 * Move one avatar's head towards the East Asian mean shape.
 * av: { rel, verts, tri, triKind } from loadAvatar (verts: { p, n, kind, eye }); kinds: body 0, head 1, hair 2.
 * Returns a log line (or null when the avatar has no fit).
 */
// Face oval (silhouette) landmarks: their depth is where the surface turns away; not used for z.
const OVAL = new Set([10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
  152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]);

/** Combined East Asian - White difference per landmark (IPD units): photographs for x and y,
 * MakeHuman's depth scaled by the factor that matches its frontal part to the photographs. */
function delta(sex) {
  const st = STATS[sex];
  // Depth outliers (a landmark lifted onto different surfaces in the two MakeHuman renders, e.g.
  // the jaw line onto the neck): median of the 9 nearest landmarks, then a plausibility clamp.
  const ref = st.mean_white;
  const zraw = st.mh_delta ? st.mh_delta.map((d, i) => (OVAL.has(i) || IRIS.has(i) ? null : d[2])) : null;
  return st.delta.map((d, i) => {
    let z = 0;
    if (zraw && zraw[i] !== null) {
      const nb = ref.slice(0, 468).map((p, j) => [Math.hypot(p[0] - ref[i][0], p[1] - ref[i][1], p[2] - ref[i][2]), j])
        .filter(([, j]) => zraw[j] !== null).sort((a, b) => a[0] - b[0]).slice(0, 9).map(([, j]) => zraw[j]).sort((a, b) => a - b);
      z = Math.max(-0.15, Math.min(0.15, nb[4])) * st.mh_scale;
    }
    return [d[0], d[1], z];
  });
}

/** Frontal measures (IPD units) that differ consistently between the groups in the photographs. */
function measures(P) {
  const F = frame(P);
  const a = (i) => F.toLocal(P[i]);
  const dist = (i, j) => Math.hypot(...v3.sub(a(i), a(j)));
  const L = STATS.landmarks;
  const tilt = Math.atan2(a(L.exo_l)[1] - a(L.endo_l)[1] + a(L.exo_r)[1] - a(L.endo_r)[1],
    a(L.exo_l)[0] - a(L.endo_l)[0] - (a(L.exo_r)[0] - a(L.endo_r)[0])) * 180 / Math.PI;
  return {
    fissure_h: -(dist(L.up_r, L.lo_r) + dist(L.up_l, L.lo_l)) / 2, // signed so that larger = East Asian
    intercanthal: dist(L.endo_r, L.endo_l),
    tilt,
    brow_lid: (dist(L.brow_r, L.up_r) + dist(L.brow_l, L.up_l)) / 2,
    face_w: dist(L.zyg_r, L.zyg_l),
  };
}

/** How East Asian a head's proportions are relative to the other Rocketbox heads of its sex
 * (mean z-score of the measures; the renders and photographs differ too much in absolute terms
 * to compare against the photo means directly, but rank the heads consistently). */
export function eastAsianScore(rel, sex) {
  const fem = (r) => /Female/.test(r);
  const pop = POP.filter((r) => fem(r) === (sex === 'f') && !/Child/.test(r) && FIT[r][152]);
  const ms = pop.map((r) => measures(FIT[r]));
  const me = measures(FIT[rel]);
  let s = 0, n = 0;
  for (const k of Object.keys(me)) {
    const v = ms.map((m) => m[k]);
    const mu = v.reduce((x, y) => x + y, 0) / v.length;
    const sd = Math.sqrt(v.reduce((x, y) => x + (y - mu) ** 2, 0) / v.length) || 1;
    s += (me[k] - mu) / sd;
    n++;
  }
  return s / n;
}

/**
 * Move one avatar's head towards the East Asian mean shape.
 * av: { rel, verts, tri, triKind } from loadAvatar (verts: { p, n, kind, eye }); kinds: body 0, head 1, hair 2.
 * amount: multiple of the mean difference; default from the head's score (most for the most
 * European proportions, least for heads that already read East Asian).
 * Returns a log line (or null when the avatar has no fit).
 */
export function eastAsianFace(av, sex, dir, opt = {}) {
  load(dir);
  sex = sex === 'f' ? 'f' : 'm';
  const fit = FIT[av.rel];
  if (!fit || [468, 473, 9, 152].some((i) => !fit[i])) return null;
  const D = delta(sex);
  const F = frame(fit);
  const score = eastAsianScore(av.rel, sex);
  const amount = opt.amount ?? Math.max(0.7, Math.min(2.6, 1.6 - 0.8 * score)) * (opt.gain ?? 1);

  // Control points: face landmarks (not the irises), world displacement.
  const ctrl = [], disp = [];
  for (let i = 0; i < 468; i++) {
    if (IRIS.has(i) || !fit[i]) continue;
    ctrl.push(fit[i]);
    disp.push(F.toWorldVec(D[i].map((d) => d * amount)));
  }
  // Thin-plate spline in 3D (kernel r), small regularisation for the dense lid points.
  const n = ctrl.length;
  const N = n + 4;
  const A = Array.from({ length: N }, () => new Float64Array(N));
  const lam = 1e-4 * F.ipd;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) A[i][j] = i === j ? lam : Math.hypot(...v3.sub(ctrl[i], ctrl[j]));
    A[i][n] = 1; A[i][n + 1] = ctrl[i][0]; A[i][n + 2] = ctrl[i][1]; A[i][n + 3] = ctrl[i][2];
    A[n][i] = 1; A[n + 1][i] = ctrl[i][0]; A[n + 2][i] = ctrl[i][1]; A[n + 3][i] = ctrl[i][2];
  }
  const B = Array.from({ length: N }, (_, i) => Float64Array.from(i < n ? disp[i] : [0, 0, 0]));
  const W = solve(A, B);
  const field = (p) => {
    const o = [W[n][0] + W[n + 1][0] * p[0] + W[n + 2][0] * p[1] + W[n + 3][0] * p[2],
      W[n][1] + W[n + 1][1] * p[0] + W[n + 2][1] * p[1] + W[n + 3][1] * p[2],
      W[n][2] + W[n + 1][2] * p[0] + W[n + 2][2] * p[1] + W[n + 3][2] * p[2]];
    for (let i = 0; i < n; i++) {
      const r = Math.hypot(p[0] - ctrl[i][0], p[1] - ctrl[i][1], p[2] - ctrl[i][2]);
      o[0] += W[i][0] * r; o[1] += W[i][1] * r; o[2] += W[i][2] * r;
    }
    return o;
  };
  // Fade: full on the face, out by 0.45 IPD beyond the nearest landmark; frozen where the head
  // meets the body (positions shared with body vertices) so the neck seam stays closed.
  const key = (p) => p.map((q) => Math.round(q * 2e4)).join(',');
  const bodyPos = new Set(av.verts.filter((v) => v.kind === 0).map((v) => key(v.p)));
  const r0 = 0.1 * F.ipd, r1 = 0.4 * F.ipd;
  // Eyeballs: centre and radius per side (lids are kept outside).
  const eyes = av.verts.filter((v) => v.eye);
  const balls = [];
  for (const s of [1, -1]) {
    const e = eyes.filter((v) => (v.p[0] - F.c[0]) * s > 0);
    if (e.length < 8) continue;
    const c = e.reduce((acc, v) => v3.add(acc, v3.scale(v.p, 1 / e.length)), [0, 0, 0]);
    const ds = e.map((v) => Math.hypot(...v3.sub(v.p, c))).sort((x, y) => x - y);
    balls.push({ c, r: ds[Math.floor(ds.length / 2)] });
  }
  const before = new Map();
  const moved = [];
  const cache = new Map();
  let maxd = 0;
  for (let vi = 0; vi < av.verts.length; vi++) {
    const v = av.verts[vi];
    if (v.kind === 0 || v.eye) continue;
    const k = key(v.p);
    if (bodyPos.has(k)) continue;
    let d = cache.get(k);
    if (d === undefined) {
      let dn = Infinity;
      for (const c of ctrl) dn = Math.min(dn, Math.hypot(v.p[0] - c[0], v.p[1] - c[1], v.p[2] - c[2]));
      if (dn >= r1) d = null;
      else {
        const t = Math.min(1, Math.max(0, (r1 - dn) / (r1 - r0)));
        // and behind the face (sides of the jaw, ears): the spline only extrapolates there
        const zl = F.toLocal(v.p)[2];
        const tb = Math.min(1, Math.max(0, (zl + 0.75) / 0.35));
        const f = t * t * (3 - 2 * t) * tb * tb * (3 - 2 * tb);
        d = v3.scale(field(v.p), f);
        // Lids: skin that was outside an eyeball stays outside it (the socket inside is left alone).
        const q = v3.add(v.p, d);
        for (const b of balls) {
          const L0 = Math.hypot(...v3.sub(v.p, b.c));
          const off = v3.sub(q, b.c);
          const L = Math.hypot(...off);
          const rmin = Math.min(L0, b.r + 0.0004);
          if (L0 >= b.r && L < rmin && L > 1e-6) d = v3.sub(v3.add(b.c, v3.scale(off, rmin / L)), v.p);
        }
      }
      cache.set(k, d);
    }
    if (!d) continue;
    if (opt.debug && Math.hypot(...d) > 0.006) opt.debug.push({ p: v.p, d });
    before.set(vi, v.p);
    v.p = v3.add(v.p, d);
    moved.push(vi);
    maxd = Math.max(maxd, Math.hypot(...d));
  }
  // Normals: keep each vertex's own shading detail, rotate by the change of its face normals.
  const fnSum = (getP) => {
    const acc = new Map();
    for (let t = 0; t < av.tri.length; t += 3) {
      const ids = [av.tri[t], av.tri[t + 1], av.tri[t + 2]];
      if (!ids.some((i) => before.has(i))) continue;
      const [pa, pb, pc] = ids.map(getP);
      const fn = v3.norm(v3.cross(v3.sub(pb, pa), v3.sub(pc, pa)));
      for (const i of ids) acc.set(i, v3.add(acc.get(i) ?? [0, 0, 0], fn));
    }
    return acc;
  };
  const nb = fnSum((i) => before.get(i) ?? av.verts[i].p);
  const na = fnSum((i) => av.verts[i].p);
  for (const vi of moved) {
    const b = nb.get(vi), aN = na.get(vi);
    if (!b || !aN) continue;
    const v = av.verts[vi];
    v.n = v3.norm(v3.add(v.n, v3.sub(v3.norm(aN), v3.norm(b))));
  }
  return `${av.rel}: score ${score.toFixed(2)} -> x${amount.toFixed(2)} of the mean difference, ${moved.length} vertices, max ${(maxd * 1000).toFixed(1)} mm`;
}


// ---------------------------------------------------------------------------- eye region texture
// The photo textures paint the eye region in: a European head keeps its double-lid crease, deep
// socket shading and arched brows whatever the mesh does. Replace the periocular skin (brow to
// upper cheek, nose side to temple) with an East Asian Rocketbox head's, warped onto the target's
// landmarks (2D thin-plate spline between the two heads' landmark UVs; the UV layouts already agree
// to ~0.5 %), colour-matched to the target's own skin around it and feathered in.
const PERI = {
  r: [46, 53, 52, 65, 55, 70, 63, 105, 66, 107, 33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7,
    111, 117, 118, 119, 120, 121, 128, 245, 226, 31, 228, 229, 230, 231, 232, 233, 244, 113, 225, 224, 223, 222, 221, 189, 143, 156, 124, 35],
  l: [276, 283, 282, 295, 285, 300, 293, 334, 296, 336, 263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249,
    340, 346, 347, 348, 349, 350, 357, 465, 446, 261, 448, 449, 450, 451, 452, 453, 464, 342, 445, 444, 443, 442, 441, 413, 372, 383, 353, 265],
};

function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const inPoly = (poly, x, y) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const srgb2lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
function lab(r, g, b) {
  const R = srgb2lin(r), G = srgb2lin(g), B = srgb2lin(b);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), Y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), Z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
function unlab(L, a, b) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const g = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
  const X = g(fx) * 0.9505, Y = g(fy), Z = g(fz) * 1.089;
  const lin = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
  return lin.map((c) => { c = Math.max(0, Math.min(1, c)); return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)); });
}

/**
 * img: target head colour texture {d, w, h} (RGBA, v up = row 0 at v 1), edited in place.
 * donorImg: the donor head's colour texture at the same size. Returns texels written.
 */
/** Landmark UVs that sit on the face skin: points lifted onto an eyeball (lid margins) land in
 * the eye's own UV island, far from their neighbours' UVs; those are dropped. */
function skinUV(rel) {
  const U = FIT._uv?.[rel];
  if (!U) return null;
  const ref = STATS.m.mean_white;
  const nb = (i) => ref.slice(0, 468).map((p, j) => [Math.hypot(p[0] - ref[i][0], p[1] - ref[i][1], p[2] - ref[i][2]), j])
    .filter(([, j]) => j !== i && U[j]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(([, j]) => U[j]);
  return U.map((u, i) => {
    if (!u || i >= 468) return null;
    const n = nb(i);
    const mu = [n.map((q) => q[0]).sort((a, b) => a - b)[4], n.map((q) => q[1]).sort((a, b) => a - b)[4]];
    return Math.hypot(u[0] - mu[0], u[1] - mu[1]) < 0.03 ? u : null;
  });
}

// Eyebrow landmarks (the first ten of each PERI list): left out when the target keeps its own brows.
const BROW = new Set([46, 53, 52, 65, 55, 70, 63, 105, 66, 107, 276, 283, 282, 295, 285, 300, 293, 334, 296, 336]);

export function eyeTransplant(img, rel, donorRel, donorImg, dir, opt = {}) {
  const brows = opt.brows ?? true;
  load(dir);
  const U = skinUV(rel), V = skinUV(donorRel);
  if (!U || !V) return 0;
  const W = img.w, H = img.h;
  const px = (uv) => [uv[0] * W, (1 - uv[1]) * H];
  // TPS (2D, kernel r^2 log r) from target pixels to donor pixels over all shared landmarks.
  const ids = [];
  for (let i = 0; i < 468; i++) if (U[i] && V[i]) ids.push(i);
  const S = ids.map((i) => px(U[i])), Dp = ids.map((i) => px(V[i]));
  const n = S.length, N = n + 3;
  const k = (r2) => (r2 > 1e-9 ? 0.5 * r2 * Math.log(r2) : 0);
  const A = Array.from({ length: N }, () => new Float64Array(N));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) A[i][j] = i === j ? 1e-3 : k((S[i][0] - S[j][0]) ** 2 + (S[i][1] - S[j][1]) ** 2);
    A[i][n] = A[n][i] = 1; A[i][n + 1] = A[n + 1][i] = S[i][0]; A[i][n + 2] = A[n + 2][i] = S[i][1];
  }
  const B = Array.from({ length: N }, (_, i) => Float64Array.from(i < n ? [Dp[i][0] - S[i][0], Dp[i][1] - S[i][1]] : [0, 0]));
  const Wt = solve(A, B);
  const warp = (x, y) => {
    let dx = Wt[n][0] + Wt[n + 1][0] * x + Wt[n + 2][0] * y, dy = Wt[n][1] + Wt[n + 1][1] * x + Wt[n + 2][1] * y;
    for (let i = 0; i < n; i++) {
      const kk = k((x - S[i][0]) ** 2 + (y - S[i][1]) ** 2);
      dx += Wt[i][0] * kk; dy += Wt[i][1] * kk;
    }
    return [x + dx, y + dy];
  };
  const sample = (im, x, y) => {
    const x0 = Math.max(0, Math.min(im.w - 2, Math.floor(x))), y0 = Math.max(0, Math.min(im.h - 2, Math.floor(y)));
    const fx = Math.min(1, Math.max(0, x - x0)), fy = Math.min(1, Math.max(0, y - y0));
    const o = [0, 0, 0];
    for (const [ox, oy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
      const q = ((y0 + oy) * im.w + x0 + ox) * 4;
      o[0] += im.d[q] * w; o[1] += im.d[q + 1] * w; o[2] += im.d[q + 2] * w;
    }
    return o;
  };
  let written = 0;
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const centre = (side) => {
    const P = PERI[side].filter((i) => U[i]).map((i) => px(U[i]));
    return [med(P.map((p) => p[0])), med(P.map((p) => p[1]))];
  };
  const [cR, cL] = [centre('r'), centre('l')];
  const eyeGap = Math.hypot(cR[0] - cL[0], cR[1] - cL[1]);
  for (const side of ['r', 'l']) {
    // Peri-orbital landmarks; drop any that landed on another UV island (far from the rest).
    let P = PERI[side].filter((i) => U[i] && (brows || !BROW.has(i))).map((i) => px(U[i]));
    const c0 = side === 'r' ? cR : cL;
    const ds = P.map((p) => Math.hypot(p[0] - c0[0], p[1] - c0[1]));
    const rm = med(ds);
    P = P.filter((_, i) => ds[i] < 2.2 * rm);
    const poly = hull(P);
    const r0 = Math.max(...poly.map((p) => Math.hypot(p[0] - c0[0], p[1] - c0[1])));
    // An eye region wider than the distance between the eyes means the layout is not a face.
    if (P.length < 12 || r0 > 0.75 * eyeGap) {
      console.log(`    eye region ${side}: skipped (radius ${r0.toFixed(0)} px vs eye gap ${eyeGap.toFixed(0)} px)`);
      continue;
    }
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    // grow the hull a little; feather over ~1/6 of its size
    const size = Math.max(...poly.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
    const grow = poly.map((p) => [cx + (p[0] - cx) * 1.08, cy + (p[1] - cy) * 1.08]);
    const fe = size * 0.22;
    const x0 = Math.max(0, Math.floor(Math.min(...grow.map((p) => p[0])) - fe)), x1 = Math.min(W - 1, Math.ceil(Math.max(...grow.map((p) => p[0])) + fe));
    const y0 = Math.max(0, Math.floor(Math.min(...grow.map((p) => p[1])) - fe)), y1 = Math.min(H - 1, Math.ceil(Math.max(...grow.map((p) => p[1])) + fe));
    const segDist = (x, y) => {
      let m = Infinity;
      for (let i = 0, j = grow.length - 1; i < grow.length; j = i++) {
        const [ax, ay] = grow[j], [bx, by] = grow[i];
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
        m = Math.min(m, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
      }
      return m;
    };
    // alpha: 1 inside the hull, smooth falloff outside over fe (inside the hull's border too, by fe/2)
    const cells = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const inside = inPoly(grow, x + 0.5, y + 0.5);
      const d = segDist(x + 0.5, y + 0.5);
      const t = inside ? 0.5 + Math.min(0.5, d / fe) : 0.5 - Math.min(0.5, d / fe);
      const a = Math.max(0, Math.min(1, t * 2));
      const al = a * a * (3 - 2 * a);
      if (al <= 0) continue;
      cells.push([x, y, al]);
    }
    // donor texels, and colour statistics (skin only: not too dark = brows/lashes, not the eye)
    const don = cells.map(([x, y]) => sample(donorImg, ...warp(x + 0.5, y + 0.5)));
    const stat = (getRGB, sel) => {
      let n0 = 0; const m = [0, 0, 0], q = [0, 0, 0];
      cells.forEach((c, i) => {
        if (!sel(c)) return;
        const L = lab(...getRGB(i));
        if (L[0] < 35) return;
        for (let j = 0; j < 3; j++) { m[j] += L[j]; q[j] += L[j] * L[j]; }
        n0++;
      });
      return m.map((v, j) => [v / n0, Math.sqrt(Math.max(1e-6, q[j] / n0 - (v / n0) ** 2))]);
    };
    const tgt = stat((i) => { const o = (cells[i][1] * W + cells[i][0]) * 4; return [img.d[o], img.d[o + 1], img.d[o + 2]]; }, (c) => c[2] < 1);
    const src = stat((i) => don[i], (c) => c[2] < 1);
    cells.forEach(([x, y, al], i) => {
      const L = lab(...don[i]);
      for (let j = 0; j < 3; j++) L[j] = tgt[j][0] + (L[j] - src[j][0]) * Math.max(0.8, Math.min(1.25, tgt[j][1] / src[j][1]));
      const c = unlab(...L);
      const o = (y * W + x) * 4;
      for (let j = 0; j < 3; j++) img.d[o + j] = Math.round(img.d[o + j] * (1 - al) + c[j] * al);
      written++;
    });
  }
  return written;
}
