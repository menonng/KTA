// Long padded coat (롱패딩), the Seoul winter staple, fitted around a
// Rocketbox body in its bind pose: a quilted tube from the shoulders to mid
// calf with a stand-up collar and two sleeves to the wrists. Radii come from
// the body mesh itself (widest point per angle and height) plus the down
// thickness, so the coat clears whatever the avatar wears underneath.
//
// Skinning: the body follows the spine bones by height; below the pelvis the
// skirt blends from the pelvis into the thighs (left/right by side, more
// towards the hem) so it swings with the legs; sleeves follow the arm bones.
// Body triangles fully inside the coat are removed (nothing pokes through).
//
// UVs go to the coat page of the atlas (a strip above the body page): torso
// u 0..0.72 around (front centre at u = 0.36), sleeves 0.72..0.86 / 0.86..1.

import { BI } from '../humans/skeleton.mjs';

const TORSO = new Set(['root', 'spineLow', 'spineMid', 'chest'].map((b) => BI[b]));
const LEGS = new Set(['upperleg.L', 'lowerleg.L', 'upperleg.R', 'lowerleg.R'].map((b) => BI[b]));
const ARMS = { L: ['clavicle.L', 'upperarm.L', 'lowerarm.L', 'wrist.L'].map((b) => BI[b]), R: ['clavicle.R', 'upperarm.R', 'lowerarm.R', 'wrist.R'].map((b) => BI[b]) };
const NSEG = 24;
const TWO_PI = Math.PI * 2;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const dom = (v) => v.skin[0][0];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * Adds the coat to `verts`/`tris` (in place). `pivot(bone)` gives bind-pose
 * joint positions (feet at y = 0). Returns the coat's v range on its page for
 * the painter: { torsoTop, hem } in metres.
 */
export function addPadding(verts, tris, pivot, opt = {}) {
  const hem = opt.hem ?? 0.36;
  const puff = opt.puff ?? 0.045;
  const neck = pivot('neck');
  const pelvis = pivot('root');
  const chest = pivot('chest');
  const thighL = pivot('upperleg.L');
  const thighR = pivot('upperleg.R');
  const knee = (pivot('lowerleg.L')[1] + pivot('lowerleg.R')[1]) / 2;
  const shL = pivot('upperarm.L');
  const shR = pivot('upperarm.R');
  const leftSign = Math.sign(thighL[0] - thighR[0]) || 1;
  const top = neck[1] - 0.03;
  const cx = (pelvis[0] + chest[0]) / 2;
  const cz = (pelvis[2] + chest[2]) / 2;

  // ---- torso / skirt radii per ring and angle (max body extent + down)
  const rings = [];
  const nR = 22;
  for (let i = 0; i < nR; i++) {
    const t = i / (nR - 1);
    // Denser rings near the top (shoulders) and the hips.
    const y = top - (top - hem) * (t * 0.85 + 0.15 * t * t);
    rings.push(y);
  }
  const R = rings.map(() => new Float64Array(NSEG).fill(0.08));
  const sample = (v, ri, y) => {
    const dx = v.p[0] - cx;
    const dz = v.p[2] - cz;
    const a = Math.atan2(dx, dz);
    const k = Math.round(((a + TWO_PI) % TWO_PI) / (TWO_PI / NSEG)) % NSEG;
    const r = Math.hypot(dx, dz);
    for (const kk of [k - 1, k, k + 1]) {
      const j = (kk + NSEG) % NSEG;
      R[ri][j] = Math.max(R[ri][j], r * (kk === k ? 1 : 0.97));
    }
  };
  for (const v of verts) {
    const b = dom(v);
    const isArm = ARMS.L.includes(b) || ARMS.R.includes(b);
    if (isArm) continue;
    if (!(TORSO.has(b) || LEGS.has(b))) continue;
    rings.forEach((y, ri) => {
      if (Math.abs(v.p[1] - y) < 0.035) sample(v, ri, y);
    });
  }
  // Shoulders: the top rings must reach out to the shoulder joints.
  const shW = Math.max(Math.abs(shL[0] - cx), Math.abs(shR[0] - cx)) + 0.05;
  rings.forEach((y, ri) => {
    const s = smooth(top - 0.02, top - 0.22, y); // 0 at the very top, 1 below the shoulders
    for (let j = 0; j < NSEG; j++) {
      const a = (j / NSEG) * TWO_PI;
      const side = Math.abs(Math.sin(a));
      if (y > top - 0.25) R[ri][j] = Math.max(R[ri][j], shW * side * (0.75 + 0.25 * s), 0.12);
    }
  });
  // Circular smoothing, down thickness, A-line below the hips, no waist pinch.
  const hipY = (thighL[1] + thighR[1]) / 2;
  let hipR = null;
  rings.forEach((y, ri) => {
    const r = R[ri];
    for (let pass = 0; pass < 2; pass++) {
      const c = Float64Array.from(r);
      for (let j = 0; j < NSEG; j++) r[j] = (c[(j + NSEG - 1) % NSEG] + 2 * c[j] + c[(j + 1) % NSEG]) / 4;
    }
    const below = y < hipY;
    for (let j = 0; j < NSEG; j++) r[j] += below ? puff + 0.025 : puff;
    if (below) {
      if (!hipR) hipR = Float64Array.from(r);
      const d = (hipY - y) / Math.max(0.1, hipY - hem);
      for (let j = 0; j < NSEG; j++) r[j] = Math.max(r[j], hipR[j] * (1 + 0.1 * d));
    }
  });
  // Waist: a padded coat hangs straight from the chest; no narrower than 92% of the ring above.
  for (let ri = 1; ri < nR; ri++) for (let j = 0; j < NSEG; j++) R[ri][j] = Math.max(R[ri][j], R[ri - 1][j] * (rings[ri] > hipY ? 0.92 : 1));

  // ---- geometry
  const coat = [];
  const pushV = (p, skin, auv) => {
    coat.push({ p, n: [0, 1, 0], uv: [0, 0], kind: 0, eye: false, skin, auv, part: 'coat', coat: true });
    return verts.length + coat.length - 1;
  };
  const spineW = (y) => {
    // Weights over the spine chain by height.
    const pts = [['root', pivot('root')[1]], ['spineLow', pivot('spineLow')[1]], ['spineMid', pivot('spineMid')[1]], ['chest', pivot('chest')[1]]];
    if (y <= pts[0][1]) return [[BI.root, 1]];
    for (let i = 0; i < pts.length - 1; i++) {
      if (y <= pts[i + 1][1]) {
        const t = (y - pts[i][1]) / (pts[i + 1][1] - pts[i][1]);
        return [[BI[pts[i][0]], 1 - t], [BI[pts[i + 1][0]], t]];
      }
    }
    return [[BI.chest, 1]];
  };
  const torsoIdx = [];
  rings.forEach((y, ri) => {
    const row = [];
    for (let j = 0; j <= NSEG; j++) {
      // Column 0 at the back (seam), front centre at j = NSEG / 2 (u = 0.36).
      const a = (j / NSEG) * TWO_PI + Math.PI;
      const r = R[ri][(j + NSEG / 2) % NSEG];
      const p = [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r];
      let skin;
      if (y >= hipY) {
        skin = spineW(y);
        // Upper sides near the shoulders lean on the clavicles.
        const side = Math.sin(a) * leftSign;
        const sh = smooth(top - 0.2, top - 0.02, y) * Math.abs(Math.sin(a));
        if (sh > 0.05) {
          const cl = side > 0 ? BI['clavicle.L'] : BI['clavicle.R'];
          skin = [...skin.map(([b, w]) => [b, w * (1 - sh * 0.6)]), [cl, sh * 0.6]];
        }
      } else {
        // Skirt: pelvis into the thighs, more towards the hem; left/right by side.
        const d = (hipY - y) / Math.max(0.1, hipY - hem);
        const kneeBoost = smooth(hipY, knee, y);
        const wLeg = Math.min(0.85, 0.2 + 0.45 * d + 0.2 * kneeBoost);
        const sL = smooth(-0.07, 0.07, (p[0] - cx) * leftSign);
        skin = [[BI.root, 1 - wLeg], [BI['upperleg.L'], wLeg * sL], [BI['upperleg.R'], wLeg * (1 - sL)]].filter((q) => q[1] > 0.001);
      }
      const vPage = (y - hem) / (top - hem);
      row.push(pushV(p, skin, [(j / NSEG) * 0.72, vPage]));
    }
    torsoIdx.push(row);
  });
  const newTris = [];
  const sleeveTris = [];
  for (let ri = 0; ri < nR - 1; ri++) {
    for (let j = 0; j < NSEG; j++) {
      const a = torsoIdx[ri][j], b = torsoIdx[ri][j + 1], c = torsoIdx[ri + 1][j], d = torsoIdx[ri + 1][j + 1];
      newTris.push(a, c, b, b, c, d);
    }
  }
  // Shoulder cap: close the top ring towards a collar ring around the neck.
  const collarR = 0.095 + puff * 0.6;
  const collarRows = [];
  for (const [h, rr] of [[top + 0.005, collarR + 0.02], [top + 0.09, collarR]]) {
    const row = [];
    for (let j = 0; j <= NSEG; j++) {
      const a = (j / NSEG) * TWO_PI + Math.PI;
      const p = [neck[0] + Math.sin(a) * rr, h, neck[2] + Math.cos(a) * rr * 1.1];
      row.push(pushV(p, [[BI.neck, 0.35], [BI.chest, 0.65]], [(j / NSEG) * 0.72, 1 - (h - top) * 0.5]));
    }
    collarRows.push(row);
  }
  for (const [r0, r1] of [[collarRows[0], torsoIdx[0]], [collarRows[1], collarRows[0]]]) {
    for (let j = 0; j < NSEG; j++) newTris.push(r0[j], r1[j], r0[j + 1], r0[j + 1], r1[j], r1[j + 1]);
  }

  // ---- sleeves
  for (const [s, bones] of Object.entries(ARMS)) {
    const pS = pivot(`upperarm.${s}`);
    const pE = pivot(`lowerarm.${s}`);
    const pW = pivot(`wrist.${s}`);
    const path = [];
    const nUp = 6, nLo = 6;
    for (let i = 0; i <= nUp; i++) path.push({ p: add(pS, scale(sub(pE, pS), i / nUp)), seg: 0, t: i / nUp });
    for (let i = 1; i <= nLo; i++) path.push({ p: add(pE, scale(sub(pW, pE), (i / nLo) * 0.92)), seg: 1, t: i / nLo });
    // Pull the sleeve top into the shoulder.
    path[0].p = add(path[0].p, scale(norm(sub([cx, pS[1], cz], pS)), 0.05));
    const armVerts = verts.filter((v) => bones.slice(1).includes(dom(v)) && !v.coat);
    const rows = [];
    path.forEach((q, i) => {
      const nxt = path[Math.min(i + 1, path.length - 1)].p;
      const prv = path[Math.max(i - 1, 0)].p;
      const dir = norm(sub(nxt, prv));
      let ax = norm(cross(dir, [0, 0, 1]));
      if (Math.hypot(...cross(dir, [0, 0, 1])) < 0.2) ax = norm(cross(dir, [1, 0, 0]));
      const bx = norm(cross(dir, ax));
      // Radius: arm extent around this point + down.
      let r = 0.045;
      for (const v of armVerts) {
        const d = sub(v.p, q.p);
        const along = dot(d, dir);
        if (Math.abs(along) > 0.035) continue;
        r = Math.max(r, Math.hypot(dot(d, ax), dot(d, bx)));
      }
      r += puff * (q.seg === 0 ? 0.9 : 0.75) + (i === 0 ? 0.03 : 0);
      const skin =
        q.seg === 0
          ? i === 0
            ? [[BI[`clavicle.${s}`], 0.35], [BI[`upperarm.${s}`], 0.65]]
            : q.t > 0.8
              ? [[BI[`upperarm.${s}`], 0.6], [BI[`lowerarm.${s}`], 0.4]]
              : [[BI[`upperarm.${s}`], 1]]
          : q.t < 0.2
            ? [[BI[`upperarm.${s}`], 0.35], [BI[`lowerarm.${s}`], 0.65]]
            : [[BI[`lowerarm.${s}`], 1]];
      const row = [];
      const u0 = s === 'L' ? 0.72 : 0.86;
      for (let j = 0; j <= NSEG / 2; j++) {
        const a = (j / (NSEG / 2)) * TWO_PI;
        const p = add(q.p, add(scale(ax, Math.cos(a) * r), scale(bx, Math.sin(a) * r)));
        row.push(pushV(p, skin, [u0 + (j / (NSEG / 2)) * 0.14, 1 - i / (path.length - 1)]));
      }
      rows.push({ row, dir, c: q.p, r });
    });
    // Wind the sleeve outward from its own axis.
    const at = (i) => (i >= verts.length ? coat[i - verts.length] : verts[i]).p;
    const A0 = rows[0].row, B0 = rows[1].row;
    const n0 = cross(sub(at(A0[1]), at(A0[0])), sub(at(B0[0]), at(A0[0])));
    const flip = dot(n0, sub(at(A0[0]), rows[0].c)) < 0;
    for (let i = 0; i < rows.length - 1; i++) {
      const A = rows[i].row, B = rows[i + 1].row;
      for (let j = 0; j < NSEG / 2; j++) {
        if (flip) sleeveTris.push(A[j], B[j], A[j + 1], A[j + 1], B[j], B[j + 1]);
        else sleeveTris.push(A[j], A[j + 1], B[j], A[j + 1], B[j + 1], B[j]);
      }
    }
    // Remove the arm's own skin inside the sleeve (keep the hands).
    for (let t = tris.length - 3; t >= 0; t -= 3) {
      const vs = [verts[tris[t]], verts[tris[t + 1]], verts[tris[t + 2]]];
      if (vs.some((v) => v.coat)) continue;
      const inside = vs.every((v) => {
        if (!bones.slice(1, 3).includes(dom(v))) return false;
        let best = Infinity, rad = 0;
        for (const q of rows) {
          const d = sub(v.p, q.c);
          const along = dot(d, q.dir);
          const perp = Math.hypot(...sub(d, scale(q.dir, along)));
          if (Math.abs(along) < 0.06 && Math.abs(along) < best) {
            best = Math.abs(along);
            rad = q.r - perp;
          }
        }
        return best < Infinity && rad > 0.01;
      });
      if (inside) tris.splice(t, 3);
    }
  }

  // ---- orient triangles outward and compute normals
  const all = (i) => (i >= verts.length ? coat[i - verts.length] : verts[i]);
  for (let t = 0; t < newTris.length; t += 3) {
    const a = all(newTris[t]).p, b = all(newTris[t + 1]).p, c = all(newTris[t + 2]).p;
    const n = cross(sub(b, a), sub(c, a));
    const m = scale(add(add(a, b), c), 1 / 3);
    // Torso and collar are star-shaped around the body axis; the shoulder cap faces up.
    const nl = Math.hypot(...n) || 1;
    const out = Math.abs(n[1]) > 0.7 * nl ? n[1] : dot(n, [m[0] - cx, 0, m[2] - cz]);
    if (out < 0) {
      const tmp = newTris[t + 1];
      newTris[t + 1] = newTris[t + 2];
      newTris[t + 2] = tmp;
    }
  }
  for (const i of sleeveTris) newTris.push(i);
  const acc = coat.map(() => [0, 0, 0]);
  for (let t = 0; t < newTris.length; t += 3) {
    const ids = [newTris[t], newTris[t + 1], newTris[t + 2]];
    const [a, b, c] = ids.map((i) => all(i).p);
    const n = cross(sub(b, a), sub(c, a));
    for (const i of ids) if (i >= verts.length) acc[i - verts.length] = add(acc[i - verts.length], n);
  }
  coat.forEach((v, i) => (v.n = norm(acc[i])));

  // ---- remove body triangles hidden inside the torso/skirt
  const ringR = (y, a) => {
    if (y > top || y < hem) return 0;
    let ri = 0;
    while (ri < nR - 1 && rings[ri + 1] > y) ri++;
    const r0 = rings[ri], r1 = rings[Math.min(ri + 1, nR - 1)];
    const t = r0 === r1 ? 0 : (r0 - y) / (r0 - r1);
    const k = Math.round(((a + TWO_PI) % TWO_PI) / (TWO_PI / NSEG)) % NSEG;
    return R[ri][k] * (1 - t) + R[Math.min(ri + 1, nR - 1)][k] * t;
  };
  for (let t = tris.length - 3; t >= 0; t -= 3) {
    const vs = [verts[tris[t]], verts[tris[t + 1]], verts[tris[t + 2]]];
    if (vs.some((v) => v.coat)) continue;
    const inside = vs.every((v) => {
      const b = dom(v);
      if (!(TORSO.has(b) || LEGS.has(b))) return false;
      if (v.p[1] > top - 0.04 || v.p[1] < hem + 0.04) return false;
      const dx = v.p[0] - cx, dz = v.p[2] - cz;
      return Math.hypot(dx, dz) < ringR(v.p[1], Math.atan2(dx, dz)) - puff * 0.5;
    });
    if (inside) tris.splice(t, 3);
  }
  for (const v of coat) verts.push(v);
  for (const i of newTris) tris.push(i);
  return { top, hem };
}

/**
 * Paints the coat page (w x h RGBA colour, normal RG + specular B): quilted
 * channels (11 cm on the body, 8 cm on the sleeves) puffed between stitch
 * lines, a front zip with a storm flap at u = 0.36, nylon sheen.
 */
export function paintCoat(w, h, colour, metres) {
  const C = new Uint8Array(w * h * 4);
  const N = new Uint8Array(w * h * 4);
  const bodyLen = metres.top - metres.hem;
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const noise = new Float32Array(64 * 64).map(() => rnd());
  const nz = (x, y) => noise[(Math.floor(y * 64) & 63) * 64 + (Math.floor(x * 64) & 63)];
  for (let y = 0; y < h; y++) {
    const v = 1 - (y + 0.5) / h; // row 0 = top of page = v 1
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w;
      const sleeve = u >= 0.72;
      const len = sleeve ? 0.62 : bodyLen;
      const pitch = sleeve ? 0.08 : 0.11;
      const q = (v * len) / pitch;
      const f = q - Math.floor(q);
      // Puff profile across a channel: high in the middle, stitched at the edges.
      const puffy = Math.sin(Math.PI * f);
      const stitch = Math.exp(-Math.pow(Math.min(f, 1 - f) / 0.035, 2));
      let k = 0.68 + 0.42 * Math.pow(puffy, 0.7) - 0.35 * stitch;
      k *= 0.95 + 0.1 * nz(u * 3.1, v * 2.3);
      let col = colour.map((c) => Math.min(255, c * k));
      // Front zip and storm flap.
      const du = Math.abs(u - 0.36) * 0.72 * 1.0;
      let spec = 105 + 70 * puffy;
      let ny = Math.cos(Math.PI * f) * 0.55; // slope across the channel (v direction)
      let nx = 0;
      if (!sleeve && du < 0.012) {
        col = colour.map((c) => c * 0.45);
        spec = 60;
        ny = 0;
      } else if (!sleeve && du < 0.03) {
        nx = (u > 0.36 ? 1 : -1) * 0.25;
      }
      const o = (y * w + x) * 4;
      C.set([col[0], col[1], col[2], 255], o);
      N.set([Math.round(128 + nx * 127), Math.round(128 + ny * 127), Math.round(spec), 255], o);
    }
  }
  return { C, N };
}
