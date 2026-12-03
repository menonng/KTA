// Short men's cut for the East Asian male head (Male_Adult_09).
//
// The library head wears long hair tied back into a ponytail. With the tail cut off it still
// read as slicked-back hair with a knot at the nape. Here it becomes the short cut most Seoul
// office workers and students wear (a soft fringe over the forehead, fuller on top, short over
// the ears and at the back):
//   - the hair cards (tied strands, knot) are dropped;
//   - the scalp gets volume: head vertices are pushed out along their normals, most on top,
//     a little for the fringe, barely at the clipped sides and nape;
//   - the scalp texture is repainted: strands flowing out from the crown whorl (forward and
//     down over the forehead, down the sides and back), made by line integral convolution of
//     noise along that flow in texture space, with a ragged fringe edge.
// Everything is a function of the rest-pose position, so vertices split along UV seams move
// together and the texture lines up across seams.
import { writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { rasterUV } from '../humans/bake.mjs';

const KIND_HEAD = 1, KIND_HAIR = 2;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (i) => {
  let h = (i * 374761393) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const vnoise = (x) => {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
};
/** Piecewise linear over sorted knots [[x, y], ...]. */
const knots = (K, x) => {
  if (x <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (x <= K[i][0]) return K[i - 1][1] + ((K[i][1] - K[i - 1][1]) * (x - K[i - 1][0])) / (K[i][0] - K[i - 1][0]);
  return K[K.length - 1][1];
};
// Hairline height above the eyes (m) by azimuth (degrees, 0 = front): fringe, temples,
// sideburn in front of the ear, over the ear, down to the nape.
const HAIRLINE = [[0, 0.04], [28, 0.043], [48, 0.05], [66, 0.036], [77, -0.004], [85, -0.002], [93, 0.03], [106, 0.028], [122, -0.03], [150, -0.08], [180, -0.092]];

/**
 * av: { verts, tri, triKind, prefix } from loadAvatar. Changes geometry in place and points
 * prefix.headC / headN / headS at repainted textures in `work`.
 */
export function shortHair(av, work, loadImg) {
  const { verts } = av;
  // Drop the hair cards.
  let cards = 0;
  for (let t = av.triKind.length - 1; t >= 0; t--) {
    if (av.triKind[t] !== KIND_HAIR) continue;
    av.tri.splice(t * 3, 3);
    av.triKind.splice(t, 1);
    cards++;
  }
  // Frame: eye height, skull centre (cranium above the eyes), top.
  const eyes = verts.filter((v) => v.eye);
  const ye = eyes.reduce((s, v) => s + v.p[1], 0) / eyes.length;
  const used = new Set();
  for (let t = 0; t < av.triKind.length; t++) if (av.triKind[t] === KIND_HEAD) for (let j = 0; j < 3; j++) used.add(av.tri[t * 3 + j]);
  const head = [...used].map((i) => verts[i]).filter((v) => !v.eye);
  const cran = head.filter((v) => v.p[1] > ye + 0.04);
  const zs = cran.map((v) => v.p[2]);
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const cx = cran.reduce((s, v) => s + v.p[0], 0) / cran.length;
  const yTop = Math.max(...head.map((v) => v.p[1]));
  const az = (p) => (Math.abs(Math.atan2(p[0] - cx, p[2] - cz)) * 180) / Math.PI;
  const line = (p) => ye + knots(HAIRLINE, az(p));
  // Hair thickness at a scalp point (m): full on top, clipped short at the sides and nape,
  // a thinner layer for the fringe.
  const thick = (p) => {
    const a = az(p), dy = p[1] - ye;
    let t = 0.0035 + (0.0115 - 0.0035) * smooth(0.035, 0.085, dy);
    if (a < 45) t = Math.min(t, 0.004 + 0.1 * Math.max(0, dy - 0.04));
    if (a > 120) t = Math.min(t, 0.0025 + 0.15 * Math.max(0, dy + 0.01));
    // The fringe thins out over its last 3 cm (no ledge where it ends on the forehead).
    return t * (a < 60 ? smooth(line(p) - 0.004, line(p) + 0.03, p[1]) : smooth(line(p), line(p) + 0.012, p[1]));
  };
  let moved = 0;
  for (const v of head) {
    const d = thick(v.p);
    if (d <= 0) continue;
    v.p = v.p.map((q, k) => q + v.n[k] * d);
    moved++;
  }
  console.log(`  short hair: ${cards} card triangles dropped, ${moved} scalp vertices raised (eyes ${ye.toFixed(3)}, top ${yTop.toFixed(3)})`);

  // ---- texture
  const S = 1024;
  const C = loadImg(av.prefix.headC, S, S), N = loadImg(av.prefix.headN, S, S), Sp = loadImg(av.prefix.headS, S, S);
  const tris = [];
  for (let t = 0; t < av.triKind.length; t++) if (av.triKind[t] === KIND_HEAD && !verts[av.tri[t * 3]].eye) tris.push(t);
  const uvs = new Float32Array(tris.length * 6);
  tris.forEach((t, k) => {
    for (let c = 0; c < 3; c++) {
      const v = verts[av.tri[t * 3 + c]];
      uvs[k * 6 + c * 2] = v.uv[0];
      uvs[k * 6 + c * 2 + 1] = 1 - v.uv[1];
    }
  });
  // Per triangle: texel -> position Jacobian solve for the flow direction in texture space.
  const crown = [cx, yTop - 0.012, cz - 0.045];
  const P = new Float32Array(S * S * 3);
  const FU = new Float32Array(S * S), FV = new Float32Array(S * S);
  const A = new Float32Array(S * S); // hair coverage
  const own = new Uint8Array(S * S);
  rasterUV(tris.length, uvs, S, (ti, f, b0, b1, b2) => {
    const t = tris[f];
    const V = [0, 1, 2].map((c) => verts[av.tri[t * 3 + c]]);
    const p = [0, 1, 2].map((k) => V[0].p[k] * b0 + V[1].p[k] * b1 + V[2].p[k] * b2);
    P.set(p, ti * 3);
    own[ti] = 1;
    // Edges in texels and in space.
    const du1 = (uvs[f * 6 + 2] - uvs[f * 6]) * S, dv1 = (uvs[f * 6 + 3] - uvs[f * 6 + 1]) * S;
    const du2 = (uvs[f * 6 + 4] - uvs[f * 6]) * S, dv2 = (uvs[f * 6 + 5] - uvs[f * 6 + 1]) * S;
    const e1 = [0, 1, 2].map((k) => V[1].p[k] - V[0].p[k]), e2 = [0, 1, 2].map((k) => V[2].p[k] - V[0].p[k]);
    const det = du1 * dv2 - du2 * dv1;
    if (Math.abs(det) < 1e-9) return;
    // dP/du and dP/dv.
    const Pu = [0, 1, 2].map((k) => (e1[k] * dv2 - e2[k] * dv1) / det);
    const Pv = [0, 1, 2].map((k) => (e2[k] * du1 - e1[k] * du2) / det);
    // Flow: away from the crown along the surface, a slight sweep to one side on the fringe.
    const a = az(p);
    const d = [p[0] - crown[0], p[1] - crown[1], p[2] - crown[2]];
    if (a < 50) d[0] += 0.25 * Math.hypot(d[0], d[1], d[2]) * (1 - a / 50);
    const n = V[0].n;
    const dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
    for (let k = 0; k < 3; k++) d[k] -= dn * n[k];
    // Least squares (du, dv) with Pu du + Pv dv = d.
    const uu = Pu[0] * Pu[0] + Pu[1] * Pu[1] + Pu[2] * Pu[2], vv = Pv[0] * Pv[0] + Pv[1] * Pv[1] + Pv[2] * Pv[2], uv = Pu[0] * Pv[0] + Pu[1] * Pv[1] + Pu[2] * Pv[2];
    const ud = Pu[0] * d[0] + Pu[1] * d[1] + Pu[2] * d[2], vd = Pv[0] * d[0] + Pv[1] * d[1] + Pv[2] * d[2];
    const dd = uu * vv - uv * uv || 1e-12;
    let fu = (vv * ud - uv * vd) / dd, fv = (uu * vd - uv * ud) / dd;
    const fl = Math.hypot(fu, fv) || 1;
    FU[ti] = fu / fl;
    FV[ti] = fv / fl;
    // Coverage: inside the hairline, its edge ragged (strand tips) on the fringe and temples.
    // Separate locks (a few degrees wide) end at different lengths, each tapering to a point.
    const lock = vnoise(a * 0.5) * 0.45 + vnoise(a * 2.3 + 7) * 0.35 + vnoise(a * 7 + 3) * 0.2;
    const tip = a < 70 ? 0.014 * lock : 0.002 * vnoise(a * 2);
    const h = line(p) - tip;
    A[ti] = smooth(h, h + (a < 70 ? 0.009 : 0.003), p[1]);
  });
  // Original long hair below the new hairline (the old nape, behind the ears) becomes clipped
  // skin: neck skin colour with a faint shadow of stubble.
  const lum = (i) => 0.2126 * C.d[i * 4] + 0.7152 * C.d[i * 4 + 1] + 0.0722 * C.d[i * 4 + 2];
  // Skin colour: median of the back of the neck below the old hair.
  const pool = [[], [], []];
  for (let i = 0; i < S * S; i++) {
    if (!own[i] || lum(i) < 90) continue;
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    if (az(p) < 130 || p[1] > ye - 0.12 || p[1] < ye - 0.16) continue;
    for (let c = 0; c < 3; c++) pool[c].push(C.d[i * 4 + c]);
  }
  const sk = pool.map((a) => (a.sort((x, y) => x - y), a.length ? a[a.length >> 1] : 180));
  const skL = 0.2126 * sk[0] + 0.7152 * sk[1] + 0.0722 * sk[2];
  for (let i = 0; i < S * S; i++) {
    if (!own[i] || A[i] >= 1) continue;
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    if (az(p) < 70 || p[1] < ye - 0.22) continue;
    // Old strands, including the fine wisps painted behind the ears: darker than the skin.
    const dark = smooth(skL - 18, skL - 55, lum(i));
    if (dark <= 0) continue;
    // Clipped fade: dense stubble just under the hairline, thinning to skin over 2.5 cm.
    const stub = 0.55 * smooth(line(p) - 0.025, line(p), p[1]);
    for (let c = 0; c < 3; c++) {
      const want = sk[c] * (1 - stub) + 26 * stub + (hash(i) - 0.5) * 6;
      C.d[i * 4 + c] = Math.round(C.d[i * 4 + c] * (1 - dark) + want * dark);
    }
  }
  // Line integral convolution of streaky noise along the flow (strands about 1.5 cm long).
  const noise = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) noise[i] = hash(i + 991);
  const L = 14;
  const lic = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    if (A[i] <= 0) continue;
    let sum = noise[i], w = 1;
    for (const dir of [1, -1]) {
      let x = (i % S) + 0.5, y = Math.floor(i / S) + 0.5;
      let pu = FU[i] * dir, pv = FV[i] * dir;
      for (let s = 0; s < L; s++) {
        x += pu;
        y += pv;
        const xi = Math.floor(x), yi = Math.floor(y);
        if (xi < 0 || yi < 0 || xi >= S || yi >= S) break;
        const j = yi * S + xi;
        if (!own[j]) break;
        // Keep heading consistent (flow is a direction field).
        let nu = FU[j], nv = FV[j];
        if (nu * pu + nv * pv < 0) {
          nu = -nu;
          nv = -nv;
        }
        pu = nu;
        pv = nv;
        const k = 1 - s / L;
        sum += noise[j] * k;
        w += k;
      }
    }
    lic[i] = sum / w;
  }
  // Contrast-normalise the LIC (it averages towards 0.5).
  let m = 0, q = 0, n = 0;
  for (let i = 0; i < S * S; i++) if (A[i] > 0.5) {
    m += lic[i];
    q += lic[i] * lic[i];
    n++;
  }
  m /= n;
  const sd = Math.sqrt(Math.max(1e-6, q / n - m * m));
  for (let i = 0; i < S * S; i++) {
    let a = A[i];
    if (a <= 0) continue;
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    const s = Math.max(-2.5, Math.min(2.5, (lic[i] - m) / sd));
    // Along the hairline the coverage follows the strands (tips, not a cut edge).
    if (a < 1) a = Math.min(1, Math.max(0, a * (1 + 0.45 * s)));
    // Clumps: low-frequency variation across strands.
    const clump = vnoise(az(p) * 0.35 + p[1] * 60) * 0.5 + vnoise(az(p) * 1.3 + p[1] * 170 + 3) * 0.5;
    // Clipped sides and back let the scalp through, fading out towards the hairline.
    const side = smooth(60, 85, az(p));
    const scalp = side * (0.3 * (1 - smooth(0.0, 0.05, p[1] - ye)) + 0.35 * (1 - smooth(line(p), line(p) + 0.025, p[1])));
    const k = Math.max(0.35, 1 + 0.22 * s + 0.25 * (clump - 0.5));
    const hair = [27 * k, 23 * k, 21 * k];
    for (let c = 0; c < 3; c++) {
      const under = C.d[i * 4 + c];
      const top = hair[c] * (1 - scalp) + 150 * scalp * [1, 0.78, 0.66][c];
      C.d[i * 4 + c] = Math.round(under * (1 - a) + top * a);
    }
    // Flat normal (the strands are in the colour), soft sheen along the strands.
    for (let c = 0; c < 3; c++) N.d[i * 4 + c] = Math.round(N.d[i * 4 + c] * (1 - a) + [128, 128, 255][c] * a);
    const sp = 40 + 30 * Math.max(0, s);
    for (let c = 0; c < 3; c++) Sp.d[i * 4 + c] = Math.round(Sp.d[i * 4 + c] * (1 - a) + sp * a);
  }
  // Texels just outside the islands take the neighbouring island colour (filtering and mips
  // would otherwise pull in the old texture there: a pale line along the parting seam, dark
  // lines of old hair down the neck).
  let cov = own.slice();
  for (let step = 0; step < 6; step++) {
    const next = cov.slice();
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const i = y * S + x;
      if (cov[i]) continue;
      let best = -1;
      for (const j of [i - 1, i + 1, i - S, i + S]) if (cov[j]) best = j;
      if (best < 0) continue;
      for (const img of [C, N, Sp]) for (let c = 0; c < 3; c++) img.d[i * 4 + c] = img.d[best * 4 + c];
      next[i] = 1;
    }
    cov = next;
  }
  const save = (img, name) => {
    const raw = join(work, name + '.raw');
    writeFileSync(raw, img.d);
    const out = join(work, name + '.png');
    // loadImg caches resized copies by file name: drop stale ones.
    for (const f of readdirSync(work)) if (f.startsWith(name + '.png.')) unlinkSync(join(work, f));
    execFileSync('python3', ['-I', join(import.meta.dirname, 'img.py'), 'save', raw, out, String(img.w), String(img.h)]);
    return out;
  };
  av.prefix = { ...av.prefix, headC: save(C, 'shorthair_head_color'), headN: save(N, 'shorthair_head_normal'), headS: save(Sp, 'shorthair_head_spec'), op: null };
}
